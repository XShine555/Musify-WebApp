import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from '#route-types/api/playlists';

import { createApiClient } from '#lib/server/api';
import { createPlaylist, loadOwnedPlaylists } from '#lib/server/playlists';

export const GET: RequestHandler = async ({ locals, fetch }) => {
	if (!locals.user) {
		error(401, 'Sign in to view playlists.');
	}

	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	const playlists = await loadOwnedPlaylists(api, locals.user.sub);

	return json(
		playlists.map((playlist) => playlist.id),
		{
			headers: { 'Cache-Control': 'private, no-store' }
		}
	);
};

export const POST: RequestHandler = async ({ locals, request, url, fetch }) => {
	if (!locals.user) {
		error(401, 'Sign in to create playlists.');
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

	return json(await createPlaylist(api, body), {
		headers: { 'Cache-Control': 'private, no-store' }
	});
};
