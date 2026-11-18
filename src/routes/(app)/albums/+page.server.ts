import type { PageServerLoad } from '#route-types/(app)/albums';

import { createApiClient, requireUser } from '#lib/server/api';
import { isLayoutPreviewEnabled } from '#lib/server/config';
import { loadUserAlbums } from '#lib/server/albums';
import { createAlbumsLayoutFixture } from '#lib/server/discovery-layout-fixture';
import { createLibraryLayoutFixture } from '#lib/server/library-layout-fixture';
import { loadOwnedPlaylists } from '#lib/server/playlists';

export const load: PageServerLoad = async ({ locals, fetch, url }) => {
	if (isLayoutPreviewEnabled() && !locals.user) {
		return {
			albums: createAlbumsLayoutFixture(),
			playlists: createLibraryLayoutFixture(),
			isIllustrative: true
		};
	}

	const user = requireUser(locals, url);
	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	const [albums, playlists] = await Promise.all([
		loadUserAlbums(api, user.sub, user.name || user.email),
		loadOwnedPlaylists(api, user.sub)
	]);

	return {
		albums,
		playlists,
		isIllustrative: false
	};
};
