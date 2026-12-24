import { error } from '@sveltejs/kit';

import type { RequestHandler } from '#route-types/api/admin/[kind]/[id]/featured';
import { requireAdminApi } from '#lib/server/admin';
import { featureAdminPlaylist, readAdminResource } from '#lib/server/admin-mutations';
import { noContent, readJsonBody, requireSameOrigin } from '#lib/server/endpoint';

export const PUT: RequestHandler = async ({ locals, request, url, fetch, params }) => {
	requireSameOrigin({ request, url });

	const { kind, id } = readAdminResource(params);

	if (kind !== 'playlist') {
		error(404, 'Not found');
	}

	const api = requireAdminApi({ locals, fetch });
	await featureAdminPlaylist(
		api,
		id,
		await readJsonBody(request, 'Invalid administration request.')
	);

	return noContent();
};
