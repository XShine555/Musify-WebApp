import { error } from '@sveltejs/kit';

import type { RequestHandler } from '#route-types/api/admin/[kind]/[id]/tracks';
import { readAdminResourceKind } from '#lib/data/admin';
import { loadAdminCollectionSongs, resolveAdminSource } from '#lib/server/admin';
import { createApiClient } from '#lib/server/api';
import { privateJson } from '#lib/server/endpoint';

export const GET: RequestHandler = async ({ locals, fetch, params }) => {
	const kind = readAdminResourceKind(params.kind);

	// Songs are listed per collection, so only playlists and albums have this route.
	if (kind === null || kind === 'song') {
		error(404, 'Not found');
	}

	const source = resolveAdminSource(locals, () =>
		createApiClient({ fetch, accessToken: locals.accessToken })
	);

	return privateJson(await loadAdminCollectionSongs(source, { kind, id: params.id }));
};
