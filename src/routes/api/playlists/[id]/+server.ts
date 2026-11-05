import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from '#route-types/api/playlists/[id]';

import { createApiClient } from '#lib/server/api';
import { deletePlaylist, updatePlaylist } from '#lib/server/playlists';

export const DELETE: RequestHandler = async ({ locals, request, url, fetch, params }) => {
	if (!locals.user) {
		error(401, 'Sign in to delete playlists.');
	}
	if (request.headers.get('origin') !== url.origin) {
		error(403, 'Invalid request origin.');
	}

	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	await deletePlaylist(api, locals.user.sub, params.id, request.signal);
	return new Response(null, {
		status: 204,
		headers: { 'Cache-Control': 'private, no-store' }
	});
};

export const PUT: RequestHandler = async ({ locals, request, url, fetch, params }) => {
	if (!locals.user) {
		error(401, 'Sign in to edit playlists.');
	}
	if (request.headers.get('origin') !== url.origin) {
		error(403, 'Invalid request origin.');
	}
	let body: unknown;
	try {
		body = await request.json();
	} catch {
		error(400, 'Invalid playlist request.');
	}

	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	return json(await updatePlaylist(api, locals.user.sub, params.id, body), {
		headers: { 'Cache-Control': 'private, no-store' }
	});
};
