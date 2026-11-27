import { json } from '@sveltejs/kit';
import type { RequestHandler } from '#route-types/api/admin/activity';

import { loadAdminActivity, readAdminListQuery, resolveAdminSource } from '#lib/server/admin';
import { createApiClient } from '#lib/server/api';

export const GET: RequestHandler = async ({ locals, fetch, url }) => {
	const source = resolveAdminSource(locals, () =>
		createApiClient({ fetch, accessToken: locals.accessToken })
	);

	return json(await loadAdminActivity(source, readAdminListQuery(url)), {
		headers: { 'Cache-Control': 'private, no-store' }
	});
};
