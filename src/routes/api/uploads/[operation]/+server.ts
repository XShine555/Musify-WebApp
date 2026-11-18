import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from '#route-types/api/uploads/[operation]';

import { createApiClient } from '#lib/server/api';
import { createUploadedTrack, reserveTrackUpload } from '#lib/server/upload';

export const POST: RequestHandler = async ({ locals, request, url, fetch, params }) => {
	if (!locals.user) {
		error(401, 'Sign in to upload songs.');
	}

	if (request.headers.get('origin') !== url.origin) {
		error(403, 'Invalid request origin.');
	}

	if (!['reserve', 'confirm'].includes(params.operation)) {
		error(404, 'Unknown upload operation.');
	}

	let body: unknown;
	try {
		body = await request.json();
	} catch {
		error(400, 'Invalid upload request.');
	}

	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	const result =
		params.operation === 'reserve'
			? await reserveTrackUpload(api, body)
			: await createUploadedTrack(api, body);

	return json(result, { headers: { 'Cache-Control': 'private, no-store' } });
};
