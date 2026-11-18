import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from '#route-types/api/albums';
import { createApiClient } from '#lib/server/api';
import { createAlbumWithTracks } from '#lib/server/albums';

export const POST: RequestHandler = async ({ locals, request, fetch, url }) => {
	if (!locals.user) {
		error(401, 'Sign in to manage albums.');
	}

	if (request.headers.get('origin') !== url.origin) {
		error(403, 'Invalid request origin.');
	}

	let body: unknown;
	try {
		body = await request.json();
	} catch {
		error(400, 'Invalid album request.');
	}

	const api = createApiClient({ fetch, accessToken: locals.accessToken });

	return json(await createAlbumWithTracks(api, locals.user.sub, body), {
		headers: { 'Cache-Control': 'private, no-store' }
	});
};
