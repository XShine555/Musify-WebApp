import type { RequestHandler } from '#route-types/api/likes';
import { createApiClient } from '#lib/server/api';
import { privateJson, requireUser } from '#lib/server/endpoint';
import { loadLikedTrackIds } from '#lib/server/library';

export const GET: RequestHandler = async ({ locals, fetch, request }) => {
	requireUser(locals, 'Sign in to access favorites.');

	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	const trackIds = await loadLikedTrackIds(api, request.signal);

	return privateJson(trackIds);
};
