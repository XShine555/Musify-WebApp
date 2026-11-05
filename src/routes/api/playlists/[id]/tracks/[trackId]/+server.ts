import { error } from '@sveltejs/kit';
import type { RequestHandler } from '#route-types/api/playlists/[id]/tracks/[trackId]';

import { createApiClient } from '#lib/server/api';
import { removePlaylistTrack } from '#lib/server/playlists';

export const DELETE: RequestHandler = async ({ locals, request, url, fetch, params }) => {
	if (!locals.user) {
		error(401, 'Sign in to change playlists.');
	}

	if (request.headers.get('origin') !== url.origin) {
		error(403, 'Invalid request origin.');
	}

	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	await removePlaylistTrack(api, locals.user.sub, params.id, params.trackId, request.signal);

	return new Response(null, { status: 204, headers: { 'Cache-Control': 'private, no-store' } });
};
