import { error } from '@sveltejs/kit';

import type { components } from '#lib/api/schema.d.ts';
import { toCatalogTrack } from '#lib/data/tracks';
import type { createTypedApiClient } from '#lib/server/api-client';
import { unwrapApiResponse } from '#lib/server/api-client';

type ApiClient = ReturnType<typeof createTypedApiClient>;
type TrackPage = components['schemas']['PaginatedResponseOfTrackApplicationResponse'];
const PAGE_SIZE = 100;
const MAX_PAGE_COUNT = 1000;

export async function collectLibraryItems<Item>(
	loadPage: (
		pageNumber: number
	) => Promise<{ items: Item[]; pageNumber: number | string; hasNextPage: boolean }>
) {
	const items: Item[] = [];

	for (let pageNumber = 1; pageNumber <= MAX_PAGE_COUNT; pageNumber += 1) {
		const page = await loadPage(pageNumber);

		if (
			!Array.isArray(page?.items) ||
			Number(page.pageNumber) !== pageNumber ||
			typeof page.hasNextPage !== 'boolean' ||
			(page.hasNextPage && !page.items.length)
		) {
			error(502, 'Musify returned invalid library pagination.');
		}

		items.push(...page.items);

		if (!page.hasNextPage) {
			return items;
		}
	}

	error(502, 'Musify exceeded the supported library pagination limit.');
}

async function collectLikedTracks(api: ApiClient, signal?: AbortSignal) {
	return collectLibraryItems(async (pageNumber): Promise<TrackPage> =>
		unwrapApiResponse(
			await api.GET('/likes', {
				params: { query: { pageNumber, pageSize: PAGE_SIZE } },
				cache: 'no-store',
				signal
			})
		)
	);
}

export async function loadLikedTracks(api: ApiClient, signal?: AbortSignal) {
	const tracks = await collectLikedTracks(api, signal);

	try {
		return tracks.map(toCatalogTrack);
	} catch {
		error(502, 'Musify returned invalid favorite tracks.');
	}
}

export async function loadLikedTrackIds(api: ApiClient, signal?: AbortSignal) {
	const tracks = await collectLikedTracks(api, signal);

	return tracks.map((track) => {
		if (typeof track?.id !== 'string' || !track.id.trim()) {
			error(502, 'Musify returned an invalid liked track ID.');
		}

		return track.id;
	});
}

export async function loadPlaylistTracks(api: ApiClient, playlistId: string, signal?: AbortSignal) {
	const tracks = await collectLibraryItems(async (pageNumber): Promise<TrackPage> =>
		unwrapApiResponse(
			await api.GET('/playlists/{id}/tracks', {
				params: { path: { id: playlistId }, query: { pageNumber, pageSize: PAGE_SIZE } },
				cache: 'no-store',
				signal
			})
		)
	);

	try {
		return tracks.map(toCatalogTrack);
	} catch {
		error(502, 'Musify returned invalid playlist tracks.');
	}
}
