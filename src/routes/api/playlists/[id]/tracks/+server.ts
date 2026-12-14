import { error } from '@sveltejs/kit';

import type { RequestHandler } from '#route-types/api/playlists/[id]/tracks';
import { isRecord } from '#lib/data/guards';
import { isUuid } from '#lib/data/ids';
import { createApiClient } from '#lib/server/api';
import {
	noContent,
	privateJson,
	readJsonBody,
	requireSameOrigin,
	requireUser
} from '#lib/server/endpoint';
import { loadPlaylistTracks } from '#lib/server/library';
import { addPlaylistTracks, loadOwnedPlaylists } from '#lib/server/playlists';

export const GET: RequestHandler = async ({ locals, params, fetch, request }) => {
	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	const tracks = await loadPlaylistTracks(api, params.id, request.signal);

	return privateJson(tracks);
};

export const POST: RequestHandler = async ({ locals, params, fetch, request, url }) => {
	const user = requireUser(locals, 'Sign in to change playlists.');
	requireSameOrigin({ request, url });

	if (!isUuid(params.id)) {
		error(404, 'Playlist not found.');
	}

	const body = await readJsonBody(request, 'A list of song IDs is required.');

	if (
		!isRecord(body) ||
		!Array.isArray(body.trackIds) ||
		body.trackIds.length === 0 ||
		!body.trackIds.every(isUuid)
	) {
		error(400, 'A list of valid song IDs is required.');
	}

	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	const playlists = await loadOwnedPlaylists(api, { userId: user.sub });
	if (!playlists.some((playlist) => playlist.id === params.id)) {
		error(404, 'Playlist not found.');
	}

	await addPlaylistTracks(api, params.id, body.trackIds);

	return noContent();
};
