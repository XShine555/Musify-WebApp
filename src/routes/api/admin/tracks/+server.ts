import { json } from '@sveltejs/kit';
import type { RequestHandler } from '#route-types/api/admin/tracks';

import { loadAdminSongs, readAdminSongQuery, resolveAdminSource } from '#lib/server/admin';
import { createApiClient } from '#lib/server/api';

export const GET: RequestHandler = async ({ locals, fetch, url }) => {
	const source = resolveAdminSource(locals, () =>
		createApiClient({ fetch, accessToken: locals.accessToken })
	);

	return json(await loadAdminSongs(source, readAdminSongQuery(url)), {
		headers: { 'Cache-Control': 'private, no-store' }
	});
};
