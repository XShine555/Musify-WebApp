import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from '#route-types/api/tracks/[id]/stream';

import { parseTrackStream } from '#lib/data/playback';
import { createApiClient, unwrapApiResponse } from '#lib/server/api';

export const GET: RequestHandler = async ({ locals, params, fetch }) => {
	if (!locals.user) {
		error(401, 'Inicia sesión para reproducir música.');
	}

	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	const result = await api.GET('/tracks/{id}/stream', {
		params: { path: { id: params.id } },
		cache: 'no-store'
	});
	const response = unwrapApiResponse(result);
	let stream;

	try {
		stream = parseTrackStream(response);
	} catch {
		error(502, 'La respuesta de reproducción no es válida.');
	}

	return json(stream, { headers: { 'Cache-Control': 'private, no-store' } });
};
