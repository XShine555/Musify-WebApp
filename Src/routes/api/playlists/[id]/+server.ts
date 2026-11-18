import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from '#route-types/api/playlists/[id]';

import { createApiClient } from '#lib/server/api';
import { changePlaylist, changePlaylistImage, deletePlaylist } from '#lib/server/playlists';

export const DELETE: RequestHandler = async ({ locals, request, url, fetch, params }) => {
	if (!locals.user) {
		error(401, 'Sign in to delete playlists.');
	}

	if (request.headers.get('origin') !== url.origin) {
		error(403, 'Invalid request origin.');
	}

	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	await deletePlaylist(api, locals.user.sub, params.id, request.signal);

	return new Response(null, {
		status: 204,
		headers: { 'Cache-Control': 'private, no-store' }
	});
};

async function readJsonBody(request: Request) {
	try {
		return (await request.json()) as unknown;
	} catch {
		error(400, 'Invalid playlist request.');
	}
}

export const PUT: RequestHandler = async ({ locals, request, url, fetch, params }) => {
	if (!locals.user) {
		error(401, 'Sign in to edit playlists.');
	}

	if (request.headers.get('origin') !== url.origin) {
		error(403, 'Invalid request origin.');
	}

	const body = await readJsonBody(request);

	const api = createApiClient({ fetch, accessToken: locals.accessToken });

	return json(await changePlaylist(api, locals.user.sub, params.id, body), {
		headers: { 'Cache-Control': 'private, no-store' }
	});
};

export const PATCH: RequestHandler = async ({ locals, request, url, fetch, params }) => {
	if (!locals.user) {
		error(401, 'Sign in to edit playlists.');
	}

	if (request.headers.get('origin') !== url.origin) {
		error(403, 'Invalid request origin.');
	}

	const body = await readJsonBody(request);

	const api = createApiClient({ fetch, accessToken: locals.accessToken });

	return json(await changePlaylistImage(api, locals.user.sub, params.id, body), {
		headers: { 'Cache-Control': 'private, no-store' }
	});
};
