import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from '#route-types/api/playlists/[id]/tracks';

import { isUploadIntentId } from '#lib/data/upload';
import { createApiClient } from '#lib/server/api';
import { loadPlaylistTracks } from '#lib/server/library';
import { addPlaylistTracks, loadOwnedPlaylists } from '#lib/server/playlists';

export const GET: RequestHandler = async ({ locals, params, fetch, request }) => {
	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	const tracks = await loadPlaylistTracks(api, params.id, request.signal);

	return json(tracks, { headers: { 'Cache-Control': 'private, no-store' } });
};

export const POST: RequestHandler = async ({ locals, params, fetch, request, url }) => {
	if (!locals.user) {
		error(401, 'Sign in to change playlists.');
	}

	if (request.headers.get('origin') !== url.origin) {
		error(403, 'Invalid request origin.');
	}

	if (!isUploadIntentId(params.id)) {
		error(404, 'Playlist not found.');
	}

	let body: unknown;
	try {
		body = await request.json();
	} catch {
		error(400, 'A list of song IDs is required.');
	}

	if (
		!body ||
		typeof body !== 'object' ||
		!('trackIds' in body) ||
		!Array.isArray(body.trackIds) ||
		body.trackIds.length === 0 ||
		!body.trackIds.every(isUploadIntentId)
	) {
		error(400, 'A list of valid song IDs is required.');
	}

	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	const playlists = await loadOwnedPlaylists(api, locals.user.sub);
	if (!playlists.some((playlist) => playlist.id === params.id)) {
		error(404, 'Playlist not found.');
	}

	await addPlaylistTracks(api, params.id, body.trackIds);

	return new Response(null, { status: 204, headers: { 'Cache-Control': 'private, no-store' } });
};
