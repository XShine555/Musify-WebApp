import { error } from '@sveltejs/kit';

import { toPlaylist } from '#lib/data/playlists';
import { unwrapApiResponse, type ApiClient } from '#lib/server/api-client';
import { convertItems, readSearchPage } from '#lib/server/pagination';

const PLAYLIST_SEARCH_PAGE_SIZE = 24;

/** The public playlists of any user whose name contains the text. */
export async function loadPlaylistSearchPage(options: {
	api: ApiClient;
	query: string;
	pageNumber: number;
	signal?: AbortSignal;
}) {
	const { api, query, pageNumber, signal } = options;
	const result = unwrapApiResponse(
		await api.GET('/playlists', {
			params: {
				query: { name: query || undefined, pageNumber, pageSize: PLAYLIST_SEARCH_PAGE_SIZE }
			},
			cache: 'no-store',
			signal
		})
	);

	const page = readSearchPage(result, {
		pageNumber,
		message: 'Musify returned invalid playlist search pagination.'
	});

	try {
		return {
			query,
			pageNumber,
			totalItemCount: page.totalItemCount,
			hasNextPage: page.hasNextPage,
			playlists: convertItems(page.items, toPlaylist)
		};
	} catch {
		error(502, 'Musify returned invalid search playlists.');
	}
}
