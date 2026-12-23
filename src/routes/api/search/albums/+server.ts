import type { RequestHandler } from '#route-types/api/search/albums';
import { loadAlbumSearchPage } from '#lib/server/album-search';
import { createApiClient } from '#lib/server/api';
import { privateJson } from '#lib/server/endpoint';
import { readSearchParameters } from '#lib/server/search';

export const GET: RequestHandler = async ({ locals, url, fetch, request }) => {
	const { query, pageNumber } = readSearchParameters(url);
	const albumSearch = await loadAlbumSearchPage({
		api: createApiClient({ fetch, accessToken: locals.accessToken }),
		query,
		pageNumber,
		signal: request.signal
	});

	return privateJson(albumSearch);
};
