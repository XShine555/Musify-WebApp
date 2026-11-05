import type { PageServerLoad } from '#route-types/(app)/music';

import { createApiClient, requireUser } from '#lib/server/api';
import { isLayoutPreviewEnabled } from '#lib/server/config';
import { loadUserMusic } from '#lib/server/music';
import { createMusicLayoutFixture } from '#lib/server/music-layout-fixture';

export const load: PageServerLoad = async ({ locals, fetch, url, depends }) => {
	depends('app:music');

	if (isLayoutPreviewEnabled() && !locals.user) {
		return { music: { tracks: createMusicLayoutFixture() } };
	}

	const user = requireUser(locals, url);
	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	const tracks = await loadUserMusic(api, user.sub);

	return { music: { tracks } };
};
