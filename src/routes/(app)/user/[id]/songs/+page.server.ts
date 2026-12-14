import type { PageServerLoad } from '#route-types/(app)/user/[id]/songs';
import { createApiClient } from '#lib/server/api';
import { streamData } from '#lib/server/stream';
import { isIllustrativeRequest } from '#lib/server/demo-session';
import { loadCreatedSongs } from '#lib/server/music';
import { createCreatedSongsLayoutFixture } from '#lib/server/music-layout-fixture';

export const load: PageServerLoad = async ({ locals, fetch, params, depends }) => {
	depends('app:music');

	if (isIllustrativeRequest(locals)) {
		return {
			createdSongs: { creatorName: 'Marina Solís', tracks: createCreatedSongsLayoutFixture() }
		};
	}

	const api = createApiClient({ fetch, accessToken: locals.accessToken });

	return { createdSongs: streamData(loadCreatedSongs(api, params.id)) };
};
