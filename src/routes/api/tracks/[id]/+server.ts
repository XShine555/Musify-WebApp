import { error } from '@sveltejs/kit';
import type { RequestHandler } from '#route-types/api/tracks/[id]';

import { createApiClient } from '#lib/server/api';

export const DELETE: RequestHandler = async ({ locals, request, url, fetch, params }) => {
	if (!locals.user) {
		error(401, 'Sign in to delete songs.');
	}

	if (request.headers.get('origin') !== url.origin) {
		error(403, 'Invalid request origin.');
	}

	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	const result = await api.DELETE('/tracks/{id}', {
		params: { path: { id: params.id } },
		cache: 'no-store',
		signal: request.signal
	});

	if (result.response.status !== 204) {
		const status = result.response.status;
		error(status >= 400 && status <= 599 ? status : 502, 'The song could not be deleted.');
	}

	return new Response(null, { status: 204, headers: { 'Cache-Control': 'private, no-store' } });
};
