import type { RequestHandler } from '#route-types/api/admin/[kind]/[id]';
import { resolveAdminSource } from '#lib/server/admin';
import {
	changeAdminAlbum,
	changeAdminPlaylist,
	changeAdminSong,
	readAdminResource
} from '#lib/server/admin-mutations';
import { createApiClient } from '#lib/server/api';
import { privateJson, readJsonBody, requireSameOrigin } from '#lib/server/endpoint';

export const PUT: RequestHandler = async ({ locals, request, url, fetch, params }) => {
	requireSameOrigin({ request, url });

	const resource = readAdminResource(params);
	const source = resolveAdminSource(locals, () =>
		createApiClient({ fetch, accessToken: locals.accessToken })
	);
	const body = await readJsonBody(request, 'Invalid administration request.');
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

	return privateJson(changed);
};
