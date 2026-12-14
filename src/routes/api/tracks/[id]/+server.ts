import { error } from '@sveltejs/kit';

import type { RequestHandler } from '#route-types/api/tracks/[id]';
import { createApiClient } from '#lib/server/api';
import {
	noContent,
	privateJson,
	readJsonBody,
	requireSameOrigin,
	requireUser,
	toUpstreamStatus
} from '#lib/server/endpoint';
import { changeTrack, changeTrackImage } from '#lib/server/tracks';

export const DELETE: RequestHandler = async ({ locals, request, url, fetch, params }) => {
	requireUser(locals, 'Sign in to delete songs.');
	requireSameOrigin({ request, url });

	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	const result = await api.DELETE('/tracks/{trackId}', {
		params: { path: { trackId: params.id } },
		cache: 'no-store',
		signal: request.signal
	});

	if (result.response.status !== 204) {
		error(toUpstreamStatus(result.response.status), 'The song could not be deleted.');
	}

	return noContent();
};

export const PUT: RequestHandler = async ({ locals, request, url, fetch, params }) => {
	requireUser(locals, 'Sign in to edit songs.');
	requireSameOrigin({ request, url });

	const body = await readJsonBody(request, 'Invalid song details.');
	const api = createApiClient({ fetch, accessToken: locals.accessToken });

	return privateJson(await changeTrack(api, params.id, body));
};

export const PATCH: RequestHandler = async ({ locals, request, url, fetch, params }) => {
	requireUser(locals, 'Sign in to edit songs.');
	requireSameOrigin({ request, url });

	const body = await readJsonBody(request, 'Invalid song details.');
	const api = createApiClient({ fetch, accessToken: locals.accessToken });

	return privateJson(await changeTrackImage(api, params.id, body));
};
