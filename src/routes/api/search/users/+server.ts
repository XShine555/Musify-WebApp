import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from '#route-types/api/search/users';

import { createApiClient } from '#lib/server/api';
import { loadUserSearchPage } from '#lib/server/user-search';
import { readSearchParameters } from '#lib/server/search';

export const GET: RequestHandler = async ({ locals, url, fetch, request }) => {
	if (!locals.user) {
		error(401, 'Sign in to search users.');
	}

	const { query, pageNumber } = readSearchParameters(url);
	const userSearch = await loadUserSearchPage({
		api: createApiClient({ fetch, accessToken: locals.accessToken }),
		query,
		pageNumber,
		signal: request.signal
	});

	return json(userSearch, { headers: { 'Cache-Control': 'private, no-store' } });
};
