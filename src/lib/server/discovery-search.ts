import { error } from '@sveltejs/kit';

import { toAlbumSummary } from '#lib/data/albums';
import { isNonnegativeInteger, parseCount } from '#lib/data/guards';
import { isApiUserId } from '#lib/data/ids';
import type { SearchCounts } from '#lib/data/search';
import type { Genre } from '#lib/data/upload';
import { loadAlbumSearchPage } from '#lib/server/album-search';
import { loadUserSearchPage } from '#lib/server/user-search';
import { loadSearchPage } from '#lib/server/search';
import { unwrapApiResponse, type ApiClient } from '#lib/server/api-client';

const PREVIEW_PAGE_SIZE_ITEMS = 3;

type CountedCategory = Exclude<keyof SearchCounts, 'playlists'>;

/** How many results the given categories have, without loading them. */
async function loadSearchCounts(
	api: ApiClient,
	query: string,
	categories: readonly CountedCategory[]
): Promise<Partial<SearchCounts>> {
	const text = query || undefined;
	const page = { pageNumber: 1, pageSize: 1 };
	const requests = {
		songs: () =>
			api.GET('/tracks', { params: { query: { name: text, ...page } }, cache: 'no-store' }),
		albums: () =>
			api.GET('/albums', { params: { query: { title: text, ...page } }, cache: 'no-store' }),
		users: () =>
			api.GET('/users', { params: { query: { usernameSearch: text, ...page } }, cache: 'no-store' })
	};
	const counts = await Promise.all(
		categories.map(async (category) => {
			const { totalItemCount } = unwrapApiResponse<{ totalItemCount: number | string }>(
				await requests[category]()
			);

			if (!isNonnegativeInteger(totalItemCount)) {
				error(502, 'Musify returned an invalid search count.');
			}

			return [category, parseCount(totalItemCount)] as const;
		})
	);

	return Object.fromEntries(counts);
}

export type SearchCategory = 'all' | 'songs' | 'albums' | 'users';

type SearchRequest = {
	category: SearchCategory;
	query: string;
	genre?: Genre;
	pageNumber: number;
};

const NO_COUNTS: SearchCounts = { songs: 0, albums: 0, playlists: 0, users: 0 };

export function countOverview(overview: {
	topResult: unknown;
	trackCount: number;
	albumCount: number;
	playlistCount: number;
	userCount: number;
}): SearchCounts {
	return {
		songs: overview.trackCount + (overview.topResult ? 1 : 0),
		albums: overview.albumCount,
		playlists: overview.playlistCount,
		users: overview.userCount
	};
}

/** The results of one category, with the counts that decide which categories can be opened. */
export async function loadSearchResults(api: ApiClient, request: SearchRequest) {
	const { category, query, genre, pageNumber } = request;
	const nothing = { overview: null, search: null, albumSearch: null, userSearch: null };

	switch (category) {
		case 'all': {
			const overview = await loadDiscoverySearch(api, query);

			return { ...nothing, counts: countOverview(overview), overview };
		}

		case 'songs': {
			// A genre narrows the list but not the count of the category.
			const [search, counts] = await Promise.all([
				loadSearchPage({ api, query, genre, pageNumber }),
				loadSearchCounts(api, query, genre ? ['songs', 'albums', 'users'] : ['albums', 'users'])
			]);

			return {
				...nothing,
				counts: { ...NO_COUNTS, songs: search.totalItemCount, ...counts },
				search
			};
		}

		case 'albums': {
			const [albumSearch, counts] = await Promise.all([
				loadAlbumSearchPage({ api, query, pageNumber }),
				loadSearchCounts(api, query, ['songs', 'users'])
			]);

			return {
				...nothing,
				counts: { ...NO_COUNTS, ...counts, albums: albumSearch.totalItemCount },
				albumSearch
			};
		}

		case 'users': {
			const [userSearch, counts] = await Promise.all([
				loadUserSearchPage({ api, query, pageNumber }),
				loadSearchCounts(api, query, ['songs', 'albums'])
			]);

			return {
				...nothing,
				counts: { ...NO_COUNTS, ...counts, users: userSearch.totalItemCount },
				userSearch
			};
		}
	}
}

export async function loadDiscoverySearch(api: ApiClient, query: string) {
	const [songs, albums, users] = await Promise.all([
		loadSearchPage({ api, query, pageNumber: 1 }),
		api
			.GET('/albums', {
				params: {
					query: { title: query || undefined, pageNumber: 1, pageSize: PREVIEW_PAGE_SIZE_ITEMS }
				},
				cache: 'no-store'
			})
			.then(unwrapApiResponse),
		api
			.GET('/users', {
				params: {
					query: {
						usernameSearch: query || undefined,
						pageNumber: 1,
						pageSize: PREVIEW_PAGE_SIZE_ITEMS
					}
				},
				cache: 'no-store'
			})
			.then(unwrapApiResponse)
	]);
	try {
		if (
			!Array.isArray(albums?.items) ||
			!Array.isArray(users?.items) ||
			users.items.some(
				(user) => !isApiUserId(user?.id) || typeof user.name !== 'string' || !user.name.trim()
			)
		) {
			throw new Error('Invalid search results.');
		}

		const topResult = songs.tracks[0] ?? null;

		return {
			tracks: songs.tracks.slice(1, 9),
			trackCount: Math.max(0, songs.totalItemCount - (topResult ? 1 : 0)),
			albums: albums.items.map((item) => toAlbumSummary(item.album)),
			albumCount: Number(albums.totalItemCount ?? albums.items.length),
			playlists: [],
			playlistCount: 0,
			users: users.items.map((user) => ({ id: user.id, name: user.name, subtitle: '' })),
			userCount: Number(users.totalItemCount ?? users.items.length),
			topResult
		};
	} catch {
		error(502, 'Musify returned invalid discovery results.');
	}
}
