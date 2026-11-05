import { error } from '@sveltejs/kit';
import type { PageServerLoad } from '#route-types/(app)/playlists/[id]';

import { createApiClient, requireUser } from '#lib/server/api';
import { isLayoutPreviewEnabled } from '#lib/server/config';
import {
	createLibraryLayoutFixture,
	createPlaylistLayoutTracks
} from '#lib/server/library-layout-fixture';
import { loadPlaylistDetails } from '#lib/server/playlists';

export const load: PageServerLoad = async ({ locals, url, fetch, params, depends }) => {
	depends('app:playlists');
	if (isLayoutPreviewEnabled() && !locals.user) {
		const playlist = createLibraryLayoutFixture().find((item) => item.id === params.id);
		if (!playlist) {
			error(404, 'Playlist not found.');
		}

		return {
			details: {
				playlist,
				tracks: params.id === 'playlist-0' ? createPlaylistLayoutTracks() : [],
				isOwned: false
			}
		};
	}
	const user = requireUser(locals, url);
	const api = createApiClient({ fetch, accessToken: locals.accessToken });

	return { details: await loadPlaylistDetails(api, user.sub, params.id) };
};
