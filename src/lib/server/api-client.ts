import createClient from 'openapi-fetch';
import { error } from '@sveltejs/kit';

import type { paths } from '#lib/api/schema';
import { toUpstreamStatus } from '#lib/server/endpoint';

export type ApiClient = ReturnType<typeof createClient<paths>>;

export function createTypedApiClient(options: {
	baseUrl: string;
	fetch: typeof fetch;
	accessToken?: string | null;
}): ApiClient {
	return createClient<paths>({
		baseUrl: options.baseUrl,
		fetch: options.fetch,
		headers: options.accessToken ? { Authorization: `Bearer ${options.accessToken}` } : undefined
	});
}

export function unwrapApiResponse<T>(result: { data?: T; error?: unknown; response: Response }): T {
	if (result.error !== undefined || result.data === undefined) {
		error(
			toUpstreamStatus(result.response.status),
			'The request to Musify could not be completed.'
		);
	}

	return result.data;
}
