import { error } from '@sveltejs/kit';

import type { RequestHandler } from '#route-types/api/admin/[kind]/[id]/tracks';
import { readAdminResourceKind } from '#lib/data/admin';
import { loadAdminCollectionSongs, requireAdminApi } from '#lib/server/admin';
import { privateJson } from '#lib/server/endpoint';

export const GET: RequestHandler = async ({ locals, fetch, params }) => {
	const kind = readAdminResourceKind(params.kind);

	// Songs are listed per collection, so only playlists and albums have this route.
	if (kind === null || kind === 'song') {
		error(404, 'Not found');
	}

	const api = requireAdminApi({ locals, fetch });

	return privateJson(await loadAdminCollectionSongs(api, { kind, id: params.id }));
};
