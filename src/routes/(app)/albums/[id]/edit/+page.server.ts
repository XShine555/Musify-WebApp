import { error } from '@sveltejs/kit';

import type { PageServerLoad } from '#route-types/(app)/albums/[id]/edit';
import { loadAlbumDetails } from '#lib/server/albums';
import { createApiClient, requireSignedInUser } from '#lib/server/api';
import { loadCompletedSongs } from '#lib/server/music';
import { streamData } from '#lib/server/stream';

export const load: PageServerLoad = async ({ locals, fetch, params, url }) => {
	const user = requireSignedInUser(locals, url);
	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	// The form starts from the saved album, so the page waits for it instead of streaming it.
	const { album, description, tracks } = await loadAlbumDetails(api, params.id);

	if (album.ownerUserId !== user.sub) {
		error(403, 'Only the owner of an album can edit it.');
	}

	return {
		original: { ...album, description, tracks },
		songs: streamData(loadCompletedSongs(api, user.sub))
	};
};
