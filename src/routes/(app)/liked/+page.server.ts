import type { PageServerLoad } from '#route-types/(app)/liked';

import { createApiClient, requireUser } from '#lib/server/api';
import { isLayoutPreviewEnabled } from '#lib/server/config';
import { createFavoritesLayoutFixture } from '#lib/server/favorites-layout-fixture';
import { loadLikedTracks } from '#lib/server/library';

export const load: PageServerLoad = async ({ locals, fetch, url, depends }) => {
	depends('app:favorites');

	if (isLayoutPreviewEnabled() && !locals.user) {
		return { favorites: { tracks: createFavoritesLayoutFixture() } };
	}

	requireUser(locals, url);
	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	const tracks = await loadLikedTracks(api);

	return { favorites: { tracks } };
};
