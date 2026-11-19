import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from '#route-types/api/tracks/upload-picture';

import { createTrackApiClient, reserveTrackPicture } from '#lib/server/tracks';

export const POST: RequestHandler = async ({ locals, request, url, fetch }) => {
	if (!locals.user) {
		error(401, 'Sign in to upload song covers.');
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

	const api = createTrackApiClient({ fetch, accessToken: locals.accessToken });

	return json(await reserveTrackPicture(api, body), {
		headers: { 'Cache-Control': 'private, no-store' }
	});
};
