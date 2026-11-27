import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from '#route-types/api/admin/[kind]/[id]';

import {
	changeAdminAlbum,
	changeAdminPlaylist,
	changeAdminSong,
	readAdminResource,
	resolveAdminSource
} from '#lib/server/admin';
import { createApiClient } from '#lib/server/api';

async function readJsonBody(request: Request): Promise<unknown> {
	try {
		return await request.json();
	} catch {
		error(400, 'Invalid administration request.');
	}
}

export const PUT: RequestHandler = async ({ locals, request, url, fetch, params }) => {
	if (request.headers.get('origin') !== url.origin) {
		error(403, 'Invalid request origin.');
	}

	const resource = readAdminResource(params);
	const source = resolveAdminSource(locals, () =>
		createApiClient({ fetch, accessToken: locals.accessToken })
	);
	const body = await readJsonBody(request);
	let changed;

	switch (resource.kind) {
		case 'song':
			changed = await changeAdminSong(source, resource.id, body);
			break;
		case 'playlist':
			changed = await changeAdminPlaylist(source, resource.id, body);
			break;
		case 'album':
			changed = await changeAdminAlbum(source, resource.id, body);
			break;
	}

	return json(changed, { headers: { 'Cache-Control': 'private, no-store' } });
};
