import type { RequestHandler } from '#route-types/api/notifications/invitations';
import { createApiClient } from '#lib/server/api';
import { noContent, readJsonBody, requireSameOrigin, requireUser } from '#lib/server/endpoint';
import { decideInvitation, readInvitationTarget } from '#lib/server/notifications';

export const POST: RequestHandler = async ({ locals, request, url, fetch }) => {
	requireUser(locals, 'Sign in to answer invitations.');
	requireSameOrigin({ request, url });

	const body = await readJsonBody(request, 'Invalid invitation.');
	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	await decideInvitation(api, readInvitationTarget(body));

	return noContent();
};
