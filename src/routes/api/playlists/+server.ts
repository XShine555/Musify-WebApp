import type { RequestHandler } from '#route-types/api/playlists';
import { createApiClient } from '#lib/server/api';
import { privateJson, readJsonBody, requireSameOrigin, requireUser } from '#lib/server/endpoint';
import { createPlaylist, loadOwnedPlaylists } from '#lib/server/playlists';

export const GET: RequestHandler = async ({ locals, fetch }) => {
	const user = requireUser(locals, 'Sign in to view playlists.');
	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	const playlists = await loadOwnedPlaylists(api, { userId: user.sub });

	return privateJson(playlists.map((playlist) => playlist.id));
};

export const POST: RequestHandler = async ({ locals, request, url, fetch }) => {
	requireUser(locals, 'Sign in to create playlists.');
	requireSameOrigin({ request, url });

	const body = await readJsonBody(request, 'Invalid playlist request.');
	const api = createApiClient({ fetch, accessToken: locals.accessToken });

	return privateJson(await createPlaylist(api, body));
};
