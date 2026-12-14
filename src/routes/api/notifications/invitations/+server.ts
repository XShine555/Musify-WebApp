import { error } from '@sveltejs/kit';
import type { RequestHandler } from '#route-types/api/notifications/invitations';

import { createApiClient } from '#lib/server/api';
import { decideInvitation, readInvitationTarget } from '#lib/server/notifications';

export const POST: RequestHandler = async ({ locals, request, url, fetch }) => {
	if (!locals.user) {
		error(401, 'Sign in to answer invitations.');
	}

	if (request.headers.get('origin') !== url.origin) {
		error(403, 'Invalid request origin.');
	}

	const body: unknown = await request.json().catch(() => null);
	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	await decideInvitation(api, readInvitationTarget(body));

	return new Response(null, { status: 204, headers: { 'Cache-Control': 'private, no-store' } });
};
