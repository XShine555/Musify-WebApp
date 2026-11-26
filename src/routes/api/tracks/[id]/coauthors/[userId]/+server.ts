import { error } from '@sveltejs/kit';
import type { RequestHandler } from '#route-types/api/tracks/[id]/coauthors/[userId]';

import { createTrackApiClient, removeTrackCoauthor } from '#lib/server/tracks';

export const DELETE: RequestHandler = async ({ locals, request, url, fetch, params }) => {
	if (!locals.user) {
		error(401, 'Sign in to remove coauthors.');
	}

	if (request.headers.get('origin') !== url.origin) {
		error(403, 'Invalid request origin.');
	}

	const api = createTrackApiClient({ fetch, accessToken: locals.accessToken });
	await removeTrackCoauthor(api, params.id, params.userId);

	return new Response(null, { status: 204, headers: { 'Cache-Control': 'private, no-store' } });
};
