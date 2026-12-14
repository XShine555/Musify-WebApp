import type { RequestHandler } from '#route-types/api/admin/tracks';
import { loadAdminSongs, readAdminSongQuery, resolveAdminSource } from '#lib/server/admin';
import { createApiClient } from '#lib/server/api';
import { privateJson } from '#lib/server/endpoint';

export const GET: RequestHandler = async ({ locals, fetch, url }) => {
	const source = resolveAdminSource(locals, () =>
		createApiClient({ fetch, accessToken: locals.accessToken })
	);

	return privateJson(await loadAdminSongs(source, readAdminSongQuery(url)));
};
