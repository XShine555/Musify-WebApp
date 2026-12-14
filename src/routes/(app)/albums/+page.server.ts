import type { PageServerLoad } from '#route-types/(app)/albums';
import { createApiClient, requireSignedInUser } from '#lib/server/api';
import { streamData } from '#lib/server/stream';
import { isIllustrativeRequest } from '#lib/server/demo-session';
import { loadUserAlbums } from '#lib/server/albums';
import { createLibraryLayoutFixture } from '#lib/server/library-layout-fixture';
import { loadOwnedPlaylists } from '#lib/server/playlists';

export const load: PageServerLoad = async ({ locals, fetch, url }) => {
	if (isIllustrativeRequest(locals)) {
		return {
			content: { albums: [], playlists: createLibraryLayoutFixture() }
		};
	}

	const user = requireSignedInUser(locals, url);
	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	const content = Promise.all([
		loadUserAlbums(api, user.sub, user.name || user.email),
		loadOwnedPlaylists(api, { userId: user.sub })
	]).then(([albums, playlists]) => ({ albums, playlists }));

	return { content: streamData(content) };
};
