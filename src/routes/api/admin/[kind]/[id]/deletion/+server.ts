import type { RequestHandler } from '#route-types/api/admin/[kind]/[id]/deletion';
import { resolveAdminSource } from '#lib/server/admin';
import { deleteAdminResource, readAdminResource } from '#lib/server/admin-mutations';
import { createApiClient } from '#lib/server/api';
import { noContent, readJsonBody, requireSameOrigin } from '#lib/server/endpoint';

export const POST: RequestHandler = async ({ locals, request, url, fetch, params }) => {
	requireSameOrigin({ request, url });

	const resource = readAdminResource(params);
	const source = resolveAdminSource(locals, () =>
		createApiClient({ fetch, accessToken: locals.accessToken })
	);

	await deleteAdminResource(
		source,
		resource,
		await readJsonBody(request, 'Invalid administration request.')
	);

	return noContent();
};
