import type { PageServerLoad } from '#route-types/(app)/explore';

import { createApiClient, requireUser } from '#lib/server/api';
import { isLayoutPreviewEnabled } from '#lib/server/config';
import { exploreLayoutGenres, loadExplore } from '#lib/server/explore';

export const load: PageServerLoad = async ({ locals, fetch, url }) => {
	if (isLayoutPreviewEnabled() && !locals.user) {
		return { genres: exploreLayoutGenres };
	}

	requireUser(locals, url);
	return { genres: await loadExplore(createApiClient({ fetch, accessToken: locals.accessToken })) };
};
