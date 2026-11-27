import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from '#route-types/api/admin/[kind]/[id]/tracks';

import { loadAdminCollectionSongs, resolveAdminSource } from '#lib/server/admin';
import { createApiClient } from '#lib/server/api';
import type { AdminCollectionKind } from '#lib/types/admin';

function readCollectionKind(value: string): AdminCollectionKind {
	switch (value) {
		case 'playlists':
			return 'playlist';
		case 'albums':
			return 'album';
		default:
			error(404, 'Not found');
	}
}

export const GET: RequestHandler = async ({ locals, fetch, params }) => {
	const kind = readCollectionKind(params.kind);
	const source = resolveAdminSource(locals, () =>
		createApiClient({ fetch, accessToken: locals.accessToken })
	);
	const songs = await loadAdminCollectionSongs(source, { kind, id: params.id });

	return json(songs, { headers: { 'Cache-Control': 'private, no-store' } });
};
