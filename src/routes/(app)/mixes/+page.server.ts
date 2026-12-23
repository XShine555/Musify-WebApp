import { redirect } from '@sveltejs/kit';

import type { PageServerLoad } from '#route-types/(app)/mixes';
import { createApiClient, requireSignedInUser } from '#lib/server/api';
import { unwrapApiResponse } from '#lib/server/api-client';

/** There is no list of mixes: the address opens the first one, or Home when there is none. */
export const load: PageServerLoad = async ({ locals, fetch, url }) => {
	requireSignedInUser(locals, url);

	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	const mixes = unwrapApiResponse(await api.GET('/mixes', { cache: 'no-store' }));
	const firstMix = Array.isArray(mixes) ? mixes[0] : undefined;

	redirect(307, firstMix ? `/mixes/${encodeURIComponent(firstMix.id)}` : '/');
};
