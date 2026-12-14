import type { PageServerLoad } from '#route-types/(app)/liked';
import { createApiClient, requireSignedInUser } from '#lib/server/api';
import { streamData } from '#lib/server/stream';
import { isIllustrativeRequest } from '#lib/server/demo-session';
import { createFavoritesLayoutFixture } from '#lib/server/favorites-layout-fixture';
import { loadLikedTracks } from '#lib/server/library';

export const load: PageServerLoad = async ({ locals, fetch, url, depends }) => {
	depends('app:favorites');

	if (isIllustrativeRequest(locals)) {
		return { favorites: { tracks: createFavoritesLayoutFixture() } };
	}

	requireSignedInUser(locals, url);
	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	const favorites = loadLikedTracks(api).then((tracks) => ({ tracks }));

	return { favorites: streamData(favorites) };
};
