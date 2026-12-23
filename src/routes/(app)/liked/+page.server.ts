import type { PageServerLoad } from '#route-types/(app)/liked';
import { createApiClient, requireSignedInUser } from '#lib/server/api';
import { streamData } from '#lib/server/stream';
import { loadLikedTracks } from '#lib/server/library';

export const load: PageServerLoad = async ({ locals, fetch, url, depends }) => {
	depends('app:favorites');

	requireSignedInUser(locals, url);
	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	const favorites = loadLikedTracks(api).then((tracks) => ({ tracks }));

	return { favorites: streamData(favorites) };
};
