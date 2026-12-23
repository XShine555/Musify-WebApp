import { error } from '@sveltejs/kit';

import type { components } from '#lib/api/schema';
import { toAlbumSummary } from '#lib/data/albums';
import { isRecord } from '#lib/data/guards';
import { unwrapApiResponse, type ApiClient } from '#lib/server/api-client';
import { readSearchPage } from '#lib/server/pagination';

const ALBUM_SEARCH_PAGE_SIZE = 24;

export async function loadAlbumSearchPage(options: {
	api: ApiClient;
	query: string;
	pageNumber: number;
	signal?: AbortSignal;
}) {
	const { api, query, pageNumber, signal } = options;
	const result = unwrapApiResponse(
		await api.GET('/albums', {
			params: {
				query: { title: query || undefined, pageNumber, pageSize: ALBUM_SEARCH_PAGE_SIZE }
			},
			cache: 'no-store',
			signal
		})
	);

	const page = readSearchPage(result, {
		pageNumber,
		message: 'Musify returned invalid album search pagination.'
	});

	try {
		return {
			query,
			pageNumber,
			totalItemCount: page.totalItemCount,
			hasNextPage: page.hasNextPage,
			albums: page.items.map((item) => toAlbumSummary(readAlbum(item)))
		};
	} catch {
		error(502, 'Musify returned invalid search albums.');
	}
}

// `toAlbumSummary` validates the fields of the album itself.
function readAlbum(item: unknown): components['schemas']['AlbumResponse'] {
	if (!isRecord(item) || !isRecord(item.album)) {
		throw new Error('Musify returned an invalid album search item.');
	}

	return item.album as components['schemas']['AlbumResponse'];
}
