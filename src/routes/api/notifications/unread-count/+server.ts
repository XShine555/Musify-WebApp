import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from '#route-types/api/notifications/unread-count';

import { createApiClient } from '#lib/server/api';
import { loadUnreadCount } from '#lib/server/notifications';

export const GET: RequestHandler = async ({ locals, request, fetch }) => {
	if (!locals.user) {
		error(401, 'Sign in to see your notifications.');
	}

	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	const count = await loadUnreadCount(api, request.signal);

	return json({ count }, { headers: { 'Cache-Control': 'private, no-store' } });
};
