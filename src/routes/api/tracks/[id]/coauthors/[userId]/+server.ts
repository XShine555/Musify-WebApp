import type { RequestHandler } from '#route-types/api/tracks/[id]/coauthors/[userId]';
import { createApiClient } from '#lib/server/api';
import { noContent, requireSameOrigin, requireUser } from '#lib/server/endpoint';
import { removeTrackCoauthor } from '#lib/server/tracks';

export const DELETE: RequestHandler = async ({ locals, request, url, fetch, params }) => {
	requireUser(locals, 'Sign in to remove coauthors.');
	requireSameOrigin({ request, url });

	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	await removeTrackCoauthor(api, params.id, params.userId);

	return noContent();
};
