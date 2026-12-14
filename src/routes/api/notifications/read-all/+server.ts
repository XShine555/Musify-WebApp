import type { RequestHandler } from '#route-types/api/notifications/read-all';
import { createApiClient } from '#lib/server/api';
import { noContent, requireSameOrigin, requireUser } from '#lib/server/endpoint';
import { markAllNotificationsRead } from '#lib/server/notifications';

export const POST: RequestHandler = async ({ locals, request, url, fetch }) => {
	requireUser(locals, 'Sign in to update your notifications.');
	requireSameOrigin({ request, url });

	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	await markAllNotificationsRead(api);

	return noContent();
};
