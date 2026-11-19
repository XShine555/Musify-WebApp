import { json } from '@sveltejs/kit';
import type { RequestHandler } from '#route-types/api/search';

import { createApiClient } from '#lib/server/api';
import { loadSearchPage, readSearchParameters } from '#lib/server/search';

export const GET: RequestHandler = async ({ locals, url, fetch, request }) => {
	const search = await loadSearchPage({
		api: createApiClient({ fetch, accessToken: locals.accessToken }),
		...readSearchParameters(url),
		signal: request.signal
	});

	return json(search, { headers: { 'Cache-Control': 'private, no-store' } });
};
