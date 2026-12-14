import { error } from '@sveltejs/kit';

import type { RequestHandler } from '#route-types/api/likes/toggle';
import { isRecord } from '#lib/data/guards';
import { isUuid } from '#lib/data/ids';
import { createApiClient } from '#lib/server/api';
import { unwrapApiResponse } from '#lib/server/api-client';
import { privateJson, readJsonBody, requireSameOrigin, requireUser } from '#lib/server/endpoint';

export const POST: RequestHandler = async ({ locals, fetch, request, url }) => {
	requireUser(locals, 'Sign in to change favorites.');
	requireSameOrigin({ request, url });

	const body = await readJsonBody(request, 'Invalid favorite request.');

	if (!isRecord(body) || !isUuid(body.trackId)) {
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

	return privateJson(isLiked);
};
