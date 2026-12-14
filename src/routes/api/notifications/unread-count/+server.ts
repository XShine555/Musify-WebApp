import type { RequestHandler } from '#route-types/api/notifications/unread-count';
import { createApiClient } from '#lib/server/api';
import { privateJson, requireUser } from '#lib/server/endpoint';
import { loadUnreadCount } from '#lib/server/notifications';

export const GET: RequestHandler = async ({ locals, request, fetch }) => {
	requireUser(locals, 'Sign in to see your notifications.');

	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	const count = await loadUnreadCount(api, request.signal);

	return privateJson({ count });
};
