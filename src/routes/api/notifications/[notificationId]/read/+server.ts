import type { RequestHandler } from '#route-types/api/notifications/[notificationId]/read';
import { createApiClient } from '#lib/server/api';
import { noContent, requireSameOrigin, requireUser } from '#lib/server/endpoint';
import { markNotificationRead, readNotificationId } from '#lib/server/notifications';

export const POST: RequestHandler = async ({ locals, request, url, fetch, params }) => {
	requireUser(locals, 'Sign in to update your notifications.');
	requireSameOrigin({ request, url });

	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	await markNotificationRead(api, readNotificationId(params.notificationId));

	return noContent();
};
