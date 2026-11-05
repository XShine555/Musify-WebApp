import type { PageServerLoad } from '#route-types/(app)/user/[id]/songs';

import { createApiClient, requireUser } from '#lib/server/api';
import { isLayoutPreviewEnabled } from '#lib/server/config';
import { loadCreatedSongs } from '#lib/server/music';
import { createCreatedSongsLayoutFixture } from '#lib/server/music-layout-fixture';

export const load: PageServerLoad = async ({ locals, fetch, url, params, depends }) => {
	depends('app:music');

	if (isLayoutPreviewEnabled() && !locals.user) {
		return {
			createdSongs: { creatorName: 'Marina Solís', tracks: createCreatedSongsLayoutFixture() }
		};
	}

	requireUser(locals, url);
	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	const createdSongs = await loadCreatedSongs(api, params.id);

	return { createdSongs };
};
