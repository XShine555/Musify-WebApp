import type { PageServerLoad } from '#route-types/(app)/user/[id]/songs';
import { createApiClient } from '#lib/server/api';
import { streamData } from '#lib/server/stream';
import { loadCreatedSongs } from '#lib/server/music';

export const load: PageServerLoad = async ({ locals, fetch, params, depends }) => {
	depends('app:music');

	const api = createApiClient({ fetch, accessToken: locals.accessToken });

	return { createdSongs: streamData(loadCreatedSongs(api, params.id)) };
};
