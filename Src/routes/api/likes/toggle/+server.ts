import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from '#route-types/api/likes/toggle';

import { createApiClient, unwrapApiResponse } from '#lib/server/api';

export const POST: RequestHandler = async ({ locals, fetch, request, url }) => {
	if (!locals.user) {
		error(401, 'Sign in to change favorites.');
	}

	if (request.headers.get('origin') !== url.origin) {
		error(403, 'Invalid request origin.');
	}

	let body: unknown;

	try {
		body = await request.json();
	} catch {
		error(400, 'Invalid favorite request.');
	}

	if (
		typeof body !== 'object' ||
		body === null ||
		!('trackId' in body) ||
		typeof body.trackId !== 'string' ||
		!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(body.trackId)
	) {
		error(400, 'Invalid track ID.');
	}

	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	const isLiked = unwrapApiResponse(
		await api.POST('/likes/toggle', {
			body: { trackId: body.trackId },
			cache: 'no-store'
		})
	);

	if (typeof isLiked !== 'boolean') {
		error(502, 'Musify returned an invalid favorite state.');
	}

	return json(isLiked, { headers: { 'Cache-Control': 'private, no-store' } });
};
