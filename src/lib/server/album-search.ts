import { error } from '@sveltejs/kit';

import { toAlbumSummary } from '#lib/data/albums';
import { unwrapApiResponse, type ApiClient } from '#lib/server/api-client';

const ALBUM_SEARCH_PAGE_SIZE = 24;

export async function loadAlbumSearchPage(options: { api: ApiClient; query: string }) {
	const { api, query } = options;
	const result = unwrapApiResponse(
		await api.GET('/albums', {
			params: {
				query: {
					title: query || undefined,
					pageNumber: 1,
					pageSize: ALBUM_SEARCH_PAGE_SIZE
				}
			},
			cache: 'no-store'
		})
	);

	if (!Array.isArray(result?.items)) {
		error(502, 'Musify returned invalid search albums.');
	}

	return {
		albums: result.items.map((item) => toAlbumSummary(item.album)),
		totalItemCount: Number(result.totalItemCount ?? result.items.length)
	};
}
