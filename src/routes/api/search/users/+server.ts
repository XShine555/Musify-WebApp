import type { RequestHandler } from '#route-types/api/search/users';
import { createApiClient } from '#lib/server/api';
import { privateJson } from '#lib/server/endpoint';
import { readSearchParameters } from '#lib/server/search';
import { loadUserSearchPage } from '#lib/server/user-search';

export const GET: RequestHandler = async ({ locals, url, fetch, request }) => {
	const { query, pageNumber } = readSearchParameters(url);
	const userSearch = await loadUserSearchPage({
		api: createApiClient({ fetch, accessToken: locals.accessToken }),
		query,
		pageNumber,
		signal: request.signal
	});

	return privateJson(userSearch);
};
