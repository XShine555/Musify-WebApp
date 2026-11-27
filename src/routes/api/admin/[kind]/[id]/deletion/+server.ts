import { error } from '@sveltejs/kit';
import type { RequestHandler } from '#route-types/api/admin/[kind]/[id]/deletion';

import { deleteAdminResource, readAdminResource, resolveAdminSource } from '#lib/server/admin';
import { createApiClient } from '#lib/server/api';

async function readJsonBody(request: Request): Promise<unknown> {
	try {
		return await request.json();
	} catch {
		error(400, 'Invalid administration request.');
	}
}

export const POST: RequestHandler = async ({ locals, request, url, fetch, params }) => {
	if (request.headers.get('origin') !== url.origin) {
		error(403, 'Invalid request origin.');
	}

	const resource = readAdminResource(params);
	const source = resolveAdminSource(locals, () =>
		createApiClient({ fetch, accessToken: locals.accessToken })
	);

	await deleteAdminResource(source, resource, await readJsonBody(request));

	return new Response(null, { status: 204, headers: { 'Cache-Control': 'private, no-store' } });
};
