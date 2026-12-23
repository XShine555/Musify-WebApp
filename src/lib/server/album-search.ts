import { error } from '@sveltejs/kit';

import { toAlbumSummary } from '#lib/data/albums';
import { unwrapApiResponse, type ApiClient } from '#lib/server/api-client';
import { convertItems, readSearchPage } from '#lib/server/pagination';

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
			albums: convertItems(page.items, (item) => toAlbumSummary(item.album))
		};
	} catch {
		error(502, 'Musify returned invalid search albums.');
	}
}
