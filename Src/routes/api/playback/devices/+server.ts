import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from '#route-types/api/playback/devices';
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
		error(401, 'Sign in to use playback devices.');
	}

	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	const result = await api.GET('/PlayBack/Devices', { cache: 'no-store' });

	return json(result.data ?? result.error, {
		status: result.response.status,
		headers: { 'Cache-Control': 'private, no-store' }
	});
};
