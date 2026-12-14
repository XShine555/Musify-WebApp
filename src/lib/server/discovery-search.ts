import { error } from '@sveltejs/kit';

import { toAlbumSummary } from '#lib/data/albums';
import { isApiUserId } from '#lib/data/ids';
import { loadSearchPage } from '#lib/server/search';
import { unwrapApiResponse, type ApiClient } from '#lib/server/api-client';

const PREVIEW_PAGE_SIZE_ITEMS = 3;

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
