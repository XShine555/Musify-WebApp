import type { PageServerLoad } from '#route-types/(app)/playlists/[id]';
import { createApiClient } from '#lib/server/api';
import { streamData } from '#lib/server/stream';
import { loadPlaylistDetails } from '#lib/server/playlists';

export const load: PageServerLoad = async ({ locals, fetch, params, depends }) => {
	depends('app:playlists');
	const api = createApiClient({ fetch, accessToken: locals.accessToken });

	return { details: streamData(loadPlaylistDetails(api, params.id)) };
};
