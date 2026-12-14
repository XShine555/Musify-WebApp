import type { RequestHandler } from '#route-types/api/albums';
import { createAlbumWithTracks } from '#lib/server/albums';
import { createApiClient } from '#lib/server/api';
import { privateJson, readJsonBody, requireSameOrigin, requireUser } from '#lib/server/endpoint';

export const POST: RequestHandler = async ({ locals, request, fetch, url }) => {
	const user = requireUser(locals, 'Sign in to manage albums.');
	requireSameOrigin({ request, url });

	const body = await readJsonBody(request, 'Invalid album request.');
	const api = createApiClient({ fetch, accessToken: locals.accessToken });

	return privateJson(await createAlbumWithTracks(api, user.sub, body));
};
