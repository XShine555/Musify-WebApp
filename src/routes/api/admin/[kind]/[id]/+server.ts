import type { RequestHandler } from '#route-types/api/admin/[kind]/[id]';
import { requireAdminApi } from '#lib/server/admin';
import {
	changeAdminAlbum,
	changeAdminCover,
	changeAdminPlaylist,
	changeAdminSong,
	readAdminResource
} from '#lib/server/admin-mutations';
import { noContent, privateJson, readJsonBody, requireSameOrigin } from '#lib/server/endpoint';

export const PUT: RequestHandler = async ({ locals, request, url, fetch, params }) => {
	requireSameOrigin({ request, url });

	const resource = readAdminResource(params);
	const api = requireAdminApi({ locals, fetch });
	const body = await readJsonBody(request, 'Invalid administration request.');
	let changed;

	switch (resource.kind) {
		case 'song':
			changed = await changeAdminSong(api, resource.id, body);
			break;
		case 'playlist':
			changed = await changeAdminPlaylist(api, resource.id, body);
			break;
		case 'album':
			changed = await changeAdminAlbum(api, resource.id, body);
			break;
	}

	return privateJson(changed);
};

export const PATCH: RequestHandler = async ({ locals, request, url, fetch, params }) => {
	requireSameOrigin({ request, url });

	const resource = readAdminResource(params);
	const api = requireAdminApi({ locals, fetch });
	await changeAdminCover(
		api,
		resource,
		await readJsonBody(request, 'Invalid administration request.')
	);

	return noContent();
};
