import { error } from '@sveltejs/kit';

import type { RequestHandler } from '#route-types/api/tracks/[id]/stream';
import { parseTrackStream } from '#lib/data/playback';
import { createApiClient } from '#lib/server/api';
import { unwrapApiResponse } from '#lib/server/api-client';
import { privateJson } from '#lib/server/endpoint';

export const GET: RequestHandler = async ({ locals, params, fetch }) => {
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
		error(502, 'The playback response is not valid.');
	}

	return privateJson(stream);
};
