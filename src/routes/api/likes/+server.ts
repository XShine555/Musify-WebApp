import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from '#route-types/api/likes';

import { createApiClient } from '#lib/server/api';
import { loadLikedTrackIds } from '#lib/server/library';

export const GET: RequestHandler = async ({ locals, fetch, request }) => {
	if (!locals.user) {
		error(401, 'Sign in to access favorites.');
	}

	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	const trackIds = await loadLikedTrackIds(api, request.signal);

	return json(trackIds, { headers: { 'Cache-Control': 'private, no-store' } });
};
