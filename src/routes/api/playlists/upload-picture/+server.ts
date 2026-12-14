import type { RequestHandler } from '#route-types/api/playlists/upload-picture';
import { createApiClient } from '#lib/server/api';
import { privateJson, readJsonBody, requireSameOrigin, requireUser } from '#lib/server/endpoint';
import { reservePlaylistCover } from '#lib/server/playlists';

export const POST: RequestHandler = async ({ locals, request, url, fetch }) => {
	requireUser(locals, 'Sign in to upload playlist covers.');
	requireSameOrigin({ request, url });

	const body = await readJsonBody(request, 'Invalid cover upload request.');
	const api = createApiClient({ fetch, accessToken: locals.accessToken });

	return privateJson(await reservePlaylistCover(api, body));
};
