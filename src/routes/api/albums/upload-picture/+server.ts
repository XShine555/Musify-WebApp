import type { RequestHandler } from '#route-types/api/albums/upload-picture';
import { reserveAlbumCover } from '#lib/server/albums';
import { createApiClient } from '#lib/server/api';
import { privateJson, readJsonBody, requireSameOrigin, requireUser } from '#lib/server/endpoint';

export const POST: RequestHandler = async ({ locals, request, fetch, url }) => {
	requireUser(locals, 'Sign in to manage albums.');
	requireSameOrigin({ request, url });

	const body = await readJsonBody(request, 'Invalid album request.');
	const api = createApiClient({ fetch, accessToken: locals.accessToken });

	return privateJson(await reserveAlbumCover(api, body));
};
