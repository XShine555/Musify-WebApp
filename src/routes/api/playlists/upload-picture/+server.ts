import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from '#route-types/api/playlists/upload-picture';

import { createApiClient } from '#lib/server/api';
import { reservePlaylistCover } from '#lib/server/playlists';

export const POST: RequestHandler = async ({ locals, request, url, fetch }) => {
	if (!locals.user) {
		error(401, 'Sign in to upload playlist covers.');
	}

	if (request.headers.get('origin') !== url.origin) {
		error(403, 'Invalid request origin.');
	}

	let body: unknown;
	try {
		body = await request.json();
	} catch {
		error(400, 'Invalid cover upload request.');
	}

	const api = createApiClient({ fetch, accessToken: locals.accessToken });

	return json(await reservePlaylistCover(api, body), {
		headers: { 'Cache-Control': 'private, no-store' }
	});
};
