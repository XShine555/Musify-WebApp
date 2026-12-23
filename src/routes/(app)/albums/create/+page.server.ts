import type { PageServerLoad } from '#route-types/(app)/albums/create';
import { createApiClient, requireSignedInUser } from '#lib/server/api';
import { streamData } from '#lib/server/stream';
import { loadCompletedSongs } from '#lib/server/music';

export const load: PageServerLoad = async ({ locals, fetch, url }) => {
	const user = requireSignedInUser(locals, url);
	const api = createApiClient({ fetch, accessToken: locals.accessToken });

	return { tracks: streamData(loadCompletedSongs(api, user.sub)) };
};
