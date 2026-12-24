import { error } from '@sveltejs/kit';

import type { components } from '#lib/api/schema';
import { toCatalogTrack } from '#lib/data/tracks';
import { unwrapApiResponse, type ApiClient } from '#lib/server/api-client';
import { convertItems } from '#lib/server/pagination';

type TrackPage = components['schemas']['PageResponseOfAddedTrackResponse'];
/** Page size used when a whole collection is read page by page. */
export const COLLECT_PAGE_SIZE_ITEMS = 100;
const MAX_PAGE_COUNT = 1000;

type CollectOptions<Item> = {
	/** Stops reading pages once this many items have been accepted. */
	limit?: number;
	accept?: (item: Item) => boolean;
};

export async function collectLibraryItems<Item>(
	loadPage: (
		pageNumber: number
	) => Promise<{ items: Item[]; pageNumber: number | string; hasNextPage: boolean }>,
	{ limit = Infinity, accept = () => true }: CollectOptions<Item> = {}
): Promise<Item[]> {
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

		items.push(...page.items.filter(accept));

		if (!page.hasNextPage || items.length >= limit) {
			return items.slice(0, limit);
		}
	}

	error(502, 'Musify exceeded the supported library pagination limit.');
}

async function collectLikedTracks(api: ApiClient, signal?: AbortSignal) {
	return collectLibraryItems(async (pageNumber): Promise<TrackPage> =>
		unwrapApiResponse(
			await api.GET('/likes', {
				params: { query: { pageNumber, pageSize: COLLECT_PAGE_SIZE_ITEMS } },
				cache: 'no-store',
				signal
			})
		)
	);
}

export async function loadLikedTracks(api: ApiClient, signal?: AbortSignal) {
	const tracks = await collectLikedTracks(api, signal);

	try {
		return convertItems(tracks, toCatalogTrack);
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
			await api.GET('/playlists/{playlistId}/tracks', {
				params: { path: { playlistId }, query: { pageNumber, pageSize: COLLECT_PAGE_SIZE_ITEMS } },
				cache: 'no-store',
				signal
			})
		)
	);

	try {
		return convertItems(tracks, toCatalogTrack);
	} catch {
		error(502, 'Musify returned invalid playlist tracks.');
	}
}
