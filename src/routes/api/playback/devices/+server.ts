import createClient from 'openapi-fetch';

import type { RequestHandler } from '#route-types/api/playback/devices';
import type { paths } from '#lib/api/playback-schema';
import { getApiBaseUrl } from '#lib/server/config';
import { privateJson, requireUser } from '#lib/server/endpoint';

function createApiClient(options: { fetch: typeof fetch; accessToken?: string | null }) {
	return createClient<paths>({
		...options,
		baseUrl: getApiBaseUrl(),
		headers: { Authorization: `Bearer ${options.accessToken}` }
	});
}

export const GET: RequestHandler = async ({ locals, fetch }) => {
	requireUser(locals, 'Sign in to use playback devices.');

	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	const result = await api.GET('/playback/devices', { cache: 'no-store' });

	return privateJson(result.data ?? result.error, { status: result.response.status });
};
