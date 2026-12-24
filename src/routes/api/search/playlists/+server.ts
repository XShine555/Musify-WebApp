import type { RequestHandler } from '#route-types/api/search/playlists';
import { createApiClient } from '#lib/server/api';
import { privateJson } from '#lib/server/endpoint';
import { loadPlaylistSearchPage } from '#lib/server/playlist-search';
import { readSearchParameters } from '#lib/server/search';

export const GET: RequestHandler = async ({ locals, url, fetch, request }) => {
	const { query, pageNumber } = readSearchParameters(url);
	const playlistSearch = await loadPlaylistSearchPage({
		api: createApiClient({ fetch, accessToken: locals.accessToken }),
		query,
		pageNumber,
		signal: request.signal
	});

	return privateJson(playlistSearch);
};
