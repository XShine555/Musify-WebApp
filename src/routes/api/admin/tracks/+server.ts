import type { RequestHandler } from '#route-types/api/admin/tracks';
import { loadAdminSongs, readAdminSongQuery, requireAdminApi } from '#lib/server/admin';
import { privateJson } from '#lib/server/endpoint';

export const GET: RequestHandler = async ({ locals, fetch, url }) => {
	const api = requireAdminApi({ locals, fetch });

	return privateJson(await loadAdminSongs(api, readAdminSongQuery(url)));
};
