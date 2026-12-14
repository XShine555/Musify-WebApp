import { error } from '@sveltejs/kit';
import type { RequestHandler } from '#route-types/api/notifications/[notificationId]/read';

import { createApiClient } from '#lib/server/api';
import { markNotificationRead, readNotificationId } from '#lib/server/notifications';

export const POST: RequestHandler = async ({ locals, request, url, fetch, params }) => {
	if (!locals.user) {
		error(401, 'Sign in to update your notifications.');
	}

	if (request.headers.get('origin') !== url.origin) {
		error(403, 'Invalid request origin.');
	}

	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	await markNotificationRead(api, readNotificationId(params.notificationId));

	return new Response(null, { status: 204, headers: { 'Cache-Control': 'private, no-store' } });
};
