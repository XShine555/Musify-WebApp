import type { RequestHandler } from '#route-types/api/admin/activity';
import { loadAdminActivity, readAdminListQuery, requireAdminApi } from '#lib/server/admin';
import { privateJson } from '#lib/server/endpoint';

export const GET: RequestHandler = async ({ locals, fetch, url }) => {
	const api = requireAdminApi({ locals, fetch });

	return privateJson(await loadAdminActivity(api, readAdminListQuery(url)));
};
