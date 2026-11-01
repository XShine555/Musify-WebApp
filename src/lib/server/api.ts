import { redirect } from '@sveltejs/kit';
import { createTypedApiClient } from './api-client';
import { getApiBaseUrl } from './config';

export { unwrapApiResponse } from './api-client';

export function createApiClient(options: { fetch: typeof fetch; accessToken?: string | null }) {
	return createTypedApiClient({ ...options, baseUrl: getApiBaseUrl() });
}

export function requireUser(locals: App.Locals, url: URL) {
	if (!locals.user) {
		redirect(303, `/auth?returnTo=${encodeURIComponent(url.pathname + url.search)}`);
	}
	return locals.user;
}
