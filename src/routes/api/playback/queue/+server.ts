import { error } from '@sveltejs/kit';
import createClient from 'openapi-fetch';

import type { RequestHandler } from '#route-types/api/playback/queue';
import type { components, paths } from '#lib/api/playback-schema';
import { isRecord } from '#lib/data/guards';
import { getApiBaseUrl } from '#lib/server/config';
import {
	noContent,
	privateJson,
	readJsonBody,
	requireSameOrigin,
	requireUser
} from '#lib/server/endpoint';

function createApiClient(options: { fetch: typeof fetch; accessToken?: string | null }) {
	return createClient<paths>({
		...options,
		baseUrl: getApiBaseUrl(),
		headers: { Authorization: `Bearer ${options.accessToken}` }
	});
}

export const GET: RequestHandler = async ({ locals, fetch }) => {
	requireUser(locals, 'Sign in to use the playback queue.');

	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	const result = await api.GET('/playback/queue', { cache: 'no-store' });

	return privateJson(result.data ?? result.error, { status: result.response.status });
};

export const POST: RequestHandler = async ({ locals, fetch, request, url }) => {
	requireUser(locals, 'Sign in to use the playback queue.');
	requireSameOrigin({ request, url });

	const payload = await readJsonBody(request, 'Invalid playback command.');

	if (!isRecord(payload)) {
		error(400, 'Invalid playback command.');
	}

	// The API validates the command; only the transport shape is checked here.
	const body = payload as components['schemas']['PlayBackCommandRequest'];
	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	const path = url.searchParams.has('checkpoint')
		? '/playback/queue/checkpoint'
		: '/playback/queue/commands';
	const result = await api.POST(path, { body });

	if (result.response.status === 204) {
		return noContent();
	}

	return privateJson(result.data ?? result.error, { status: result.response.status });
};
