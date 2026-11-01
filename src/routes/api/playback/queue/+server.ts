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
	if (!locals.user) error(401, 'Sign in to use the playback queue.');
	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	const result = await api.GET('/PlayBack/Queue', { cache: 'no-store' });
	return json(result.data ?? result.error, {
		status: result.response.status,
		headers: { 'Cache-Control': 'private, no-store' }
	});
};

export const POST: RequestHandler = async ({ locals, fetch, request }) => {
	if (!locals.user) error(401, 'Sign in to use the playback queue.');
	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	const result = await api.POST('/PlayBack/Queue/Commands', { body: await request.json() });
	return json(result.data ?? result.error, {
		status: result.response.status,
		headers: { 'Cache-Control': 'private, no-store' }
	});
};
