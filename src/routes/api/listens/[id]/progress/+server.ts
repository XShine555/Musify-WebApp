import { error } from '@sveltejs/kit';

import type { RequestHandler } from '#route-types/api/listens/[id]/progress';
import { isRecord } from '#lib/data/guards';
import { createApiClient } from '#lib/server/api';
import {
	noContent,
	readJsonBody,
	requireSameOrigin,
	requireUser,
	toUpstreamStatus
} from '#lib/server/endpoint';

export const PUT: RequestHandler = async ({ locals, params, request, url, fetch }) => {
	requireUser(locals, 'Sign in to record the listen.');
	requireSameOrigin({ request, url });

	const body = await readJsonBody(request, 'The request is not valid.');

	if (
		!isRecord(body) ||
		typeof body.playedSeconds !== 'number' ||
		!Number.isFinite(body.playedSeconds) ||
		body.playedSeconds < 0
	) {
		error(400, 'The listen time is not valid.');
	}

	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	const result = await api.PUT('/tracks/listens/{listenId}/progress', {
		params: { path: { listenId: params.id } },
		body: { playedSeconds: body.playedSeconds },
		cache: 'no-store'
	});

	if (!result.response.ok) {
		error(toUpstreamStatus(result.response.status), 'The listen could not be recorded.');
	}

	return noContent();
};
