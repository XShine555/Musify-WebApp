import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from '#route-types/api/notifications';

import { createApiClient } from '#lib/server/api';
import { loadNotificationPage } from '#lib/server/notifications';
import { readPageNumber } from '#lib/server/pagination';

export const GET: RequestHandler = async ({ locals, request, url, fetch }) => {
	if (!locals.user) {
		error(401, 'Sign in to see your notifications.');
	}

	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	const page = await loadNotificationPage(api, readPageNumber(url), request.signal);

	return json(page, { headers: { 'Cache-Control': 'private, no-store' } });
};
