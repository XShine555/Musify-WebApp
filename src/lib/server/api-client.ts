import createClient from 'openapi-fetch';
import { error } from '@sveltejs/kit';

import type { paths } from '#lib/api/schema';

export function createTypedApiClient(options: {
	baseUrl: string;
	fetch: typeof fetch;
	accessToken?: string | null;
}) {
	return createClient<paths>({
		baseUrl: options.baseUrl,
		fetch: options.fetch,
		headers: options.accessToken ? { Authorization: `Bearer ${options.accessToken}` } : undefined
	});
}

export function unwrapApiResponse<T>(result: { data?: T; error?: unknown; response: Response }): T {
	if (result.error !== undefined || result.data === undefined) {
		const status = result.response.status;

		error(
			status >= 400 && status <= 599 ? status : 502,
			'No se pudo completar la petición a Musify.'
		);
	}

	return result.data;
}
