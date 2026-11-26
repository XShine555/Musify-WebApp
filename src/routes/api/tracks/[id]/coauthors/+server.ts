import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from '#route-types/api/tracks/[id]/coauthors';

import { createTrackApiClient, inviteTrackCoauthors, loadTrackCoauthors } from '#lib/server/tracks';

async function readJsonBody(request: Request) {
	try {
		return (await request.json()) as unknown;
	} catch {
		error(400, 'Invalid coauthors.');
	}
}

export const GET: RequestHandler = async ({ locals, fetch, params }) => {
	if (!locals.user) {
		error(401, 'Sign in to see coauthors.');
	}

	const api = createTrackApiClient({ fetch, accessToken: locals.accessToken });

	return json(await loadTrackCoauthors(api, params.id), {
		headers: { 'Cache-Control': 'private, no-store' }
	});
};

export const POST: RequestHandler = async ({ locals, request, url, fetch, params }) => {
	if (!locals.user) {
		error(401, 'Sign in to invite coauthors.');
	}

	if (request.headers.get('origin') !== url.origin) {
		error(403, 'Invalid request origin.');
	}

	const body = await readJsonBody(request);
	const api = createTrackApiClient({ fetch, accessToken: locals.accessToken });

	return json(await inviteTrackCoauthors(api, params.id, body), {
		headers: { 'Cache-Control': 'private, no-store' }
	});
};
