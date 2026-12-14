import type { RequestHandler } from '#route-types/api/playlists/[id]';
import { createApiClient } from '#lib/server/api';
import {
	noContent,
	privateJson,
	readJsonBody,
	requireSameOrigin,
	requireUser
} from '#lib/server/endpoint';
import { changePlaylist, changePlaylistImage, deletePlaylist } from '#lib/server/playlists';

export const DELETE: RequestHandler = async ({ locals, request, url, fetch, params }) => {
	const user = requireUser(locals, 'Sign in to delete playlists.');
	requireSameOrigin({ request, url });

	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	await deletePlaylist(api, user.sub, params.id, request.signal);

	return noContent();
};

export const PUT: RequestHandler = async ({ locals, request, url, fetch, params }) => {
	const user = requireUser(locals, 'Sign in to edit playlists.');
	requireSameOrigin({ request, url });

	const body = await readJsonBody(request, 'Invalid playlist request.');
	const api = createApiClient({ fetch, accessToken: locals.accessToken });

	return privateJson(await changePlaylist(api, user.sub, params.id, body));
};

export const PATCH: RequestHandler = async ({ locals, request, url, fetch, params }) => {
	const user = requireUser(locals, 'Sign in to edit playlists.');
	requireSameOrigin({ request, url });

	const body = await readJsonBody(request, 'Invalid playlist request.');
	const api = createApiClient({ fetch, accessToken: locals.accessToken });

	return privateJson(await changePlaylistImage(api, user.sub, params.id, body));
};
