import type { RequestHandler } from '#route-types/api/notifications';
import { createApiClient } from '#lib/server/api';
import { privateJson, requireUser } from '#lib/server/endpoint';
import { loadNotificationPage } from '#lib/server/notifications';
import { readPageNumber } from '#lib/server/pagination';

export const GET: RequestHandler = async ({ locals, request, url, fetch }) => {
	requireUser(locals, 'Sign in to see your notifications.');

	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	const page = await loadNotificationPage(api, readPageNumber(url), request.signal);

	return privateJson(page);
};
