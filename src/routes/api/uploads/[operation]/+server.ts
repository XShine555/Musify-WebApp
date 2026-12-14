import { error } from '@sveltejs/kit';

import type { RequestHandler } from '#route-types/api/uploads/[operation]';
import { createApiClient } from '#lib/server/api';
import { privateJson, readJsonBody, requireSameOrigin, requireUser } from '#lib/server/endpoint';
import { createUploadedTrack, reserveTrackUpload } from '#lib/server/upload';

export const POST: RequestHandler = async ({ locals, request, url, fetch, params }) => {
	requireUser(locals, 'Sign in to upload songs.');
	requireSameOrigin({ request, url });

	if (!['reserve', 'confirm'].includes(params.operation)) {
		error(404, 'Unknown upload operation.');
	}

	const body = await readJsonBody(request, 'Invalid upload request.');
	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	const result =
		params.operation === 'reserve'
			? await reserveTrackUpload(api, body)
			: await createUploadedTrack(api, body);

	return privateJson(result);
};
