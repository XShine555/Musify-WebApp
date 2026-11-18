import { redirect } from '@sveltejs/kit';
import { createTypedApiClient } from '#lib/server/api-client';
import { getApiBaseUrl } from '#lib/server/config';

export { unwrapApiResponse } from '#lib/server/api-client';

export function createApiClient(options: { fetch: typeof fetch; accessToken?: string | null }) {
	return createTypedApiClient({ ...options, baseUrl: getApiBaseUrl() });
}

export function requireUser(locals: App.Locals, url: URL) {
	if (!locals.user) {
		redirect(303, `/auth?returnTo=${encodeURIComponent(url.pathname + url.search)}`);
	}

	return locals.user;
}
