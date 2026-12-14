import { error } from '@sveltejs/kit';

import type { PageServerLoad } from '#route-types/(app)/playlists/[id]';
import { createApiClient } from '#lib/server/api';
import { streamData } from '#lib/server/stream';
import { isIllustrativeRequest } from '#lib/server/demo-session';
import {
	createLibraryLayoutFixture,
	createPlaylistLayoutTracks
} from '#lib/server/library-layout-fixture';
import { loadPlaylistDetails } from '#lib/server/playlists';

export const load: PageServerLoad = async ({ locals, fetch, params, depends }) => {
	depends('app:playlists');
	if (isIllustrativeRequest(locals)) {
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

	const user = locals.user;
	const api = createApiClient({ fetch, accessToken: locals.accessToken });

	return { details: streamData(loadPlaylistDetails(api, user?.sub ?? null, params.id)) };
};
