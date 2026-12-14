import type { RequestHandler } from '#route-types/api/tracks/[id]/coauthors';
import { createApiClient } from '#lib/server/api';
import { privateJson, readJsonBody, requireSameOrigin, requireUser } from '#lib/server/endpoint';
import { inviteTrackCoauthors, loadTrackCoauthors } from '#lib/server/tracks';

export const GET: RequestHandler = async ({ locals, fetch, params }) => {
	requireUser(locals, 'Sign in to see coauthors.');

	const api = createApiClient({ fetch, accessToken: locals.accessToken });

	return privateJson(await loadTrackCoauthors(api, params.id));
};

export const POST: RequestHandler = async ({ locals, request, url, fetch, params }) => {
	requireUser(locals, 'Sign in to invite coauthors.');
	requireSameOrigin({ request, url });

	const body = await readJsonBody(request, 'Invalid coauthors.');
	const api = createApiClient({ fetch, accessToken: locals.accessToken });

	return privateJson(await inviteTrackCoauthors(api, params.id, body));
};
