import { changeTrack, changeTrackImage, createTrackApiClient } from '#lib/server/tracks';
import { error, json } from '@sveltejs/kit';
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
	const result = await api.DELETE('/tracks/{trackId}', {
		params: { path: { trackId: params.id } },
		cache: 'no-store',
		signal: request.signal
	});

	if (result.response.status !== 204) {
		const status = result.response.status;
		error(status >= 400 && status <= 599 ? status : 502, 'The song could not be deleted.');
	}

	return new Response(null, { status: 204, headers: { 'Cache-Control': 'private, no-store' } });
};

async function readJsonBody(request: Request) {
	try {
		return (await request.json()) as unknown;
	} catch {
		error(400, 'Invalid song details.');
	}
}

export const PUT: RequestHandler = async ({ locals, request, url, fetch, params }) => {
	if (!locals.user) {
		error(401, 'Sign in to edit songs.');
	}

	if (request.headers.get('origin') !== url.origin) {
		error(403, 'Invalid request origin.');
	}

	const body = await readJsonBody(request);
	const api = createTrackApiClient({ fetch, accessToken: locals.accessToken });

	return json(await changeTrack(api, params.id, body), {
		headers: { 'Cache-Control': 'private, no-store' }
	});
};

export const PATCH: RequestHandler = async ({ locals, request, url, fetch, params }) => {
	if (!locals.user) {
		error(401, 'Sign in to edit songs.');
	}

	if (request.headers.get('origin') !== url.origin) {
		error(403, 'Invalid request origin.');
	}

	const body = await readJsonBody(request);
	const api = createTrackApiClient({ fetch, accessToken: locals.accessToken });

	return json(await changeTrackImage(api, params.id, body), {
		headers: { 'Cache-Control': 'private, no-store' }
	});
};
