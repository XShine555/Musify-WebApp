import type { RequestHandler } from '#route-types/api/admin/[kind]/[id]/deletion';
import { requireAdminApi } from '#lib/server/admin';
import { deleteAdminResource, readAdminResource } from '#lib/server/admin-mutations';
import { noContent, readJsonBody, requireSameOrigin } from '#lib/server/endpoint';

export const POST: RequestHandler = async ({ locals, request, url, fetch, params }) => {
	requireSameOrigin({ request, url });

	const resource = readAdminResource(params);
	const api = requireAdminApi({ locals, fetch });

	await deleteAdminResource(
		api,
		resource,
		await readJsonBody(request, 'Invalid administration request.')
	);

	return noContent();
};
