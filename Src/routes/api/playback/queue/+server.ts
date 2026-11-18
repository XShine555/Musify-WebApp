import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from '#route-types/api/playback/queue';
import createClient from 'openapi-fetch';
import type { paths } from '#lib/api/playback-schema';
import { getApiBaseUrl } from '#lib/server/config';

function createApiClient(options: { fetch: typeof fetch; accessToken?: string | null }) {
	return createClient<paths>({
		...options,
		baseUrl: getApiBaseUrl(),
		headers: { Authorization: `Bearer ${options.accessToken}` }
	});
}

export const GET: RequestHandler = async ({ locals, fetch }) => {
	if (!locals.user) {
		error(401, 'Sign in to use the playback queue.');
	}

	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	const result = await api.GET('/PlayBack/Queue', { cache: 'no-store' });

	return json(result.data ?? result.error, {
		status: result.response.status,
		headers: { 'Cache-Control': 'private, no-store' }
	});
};

export const POST: RequestHandler = async ({ locals, fetch, request, url }) => {
	if (!locals.user) {
		error(401, 'Sign in to use the playback queue.');
	}

	if (request.headers.get('origin') !== url.origin) {
		error(403, 'The request origin is invalid.');
	}

	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	const body = await request.json();
	const path = url.searchParams.has('checkpoint')
		? '/PlayBack/Queue/Checkpoint'
		: '/PlayBack/Queue/Commands';
	const result = await api.POST(path, { body });
	if (result.response.status === 204) {
		return new Response(null, { status: 204, headers: { 'Cache-Control': 'private, no-store' } });
	}

	return json(result.data ?? result.error, {
		status: result.response.status,
		headers: { 'Cache-Control': 'private, no-store' }
	});
};
