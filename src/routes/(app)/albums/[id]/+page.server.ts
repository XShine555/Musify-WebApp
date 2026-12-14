import { error } from '@sveltejs/kit';

import type { PageServerLoad } from '#route-types/(app)/albums/[id]';
import { createApiClient } from '#lib/server/api';
import { streamData } from '#lib/server/stream';
import { loadAlbumDetails } from '#lib/server/albums';
import { isIllustrativeRequest } from '#lib/server/demo-session';

export const load: PageServerLoad = async ({ locals, fetch, params }) => {
	// The illustrative preview has no real albums to open.
	if (isIllustrativeRequest(locals)) {
		error(404, 'Album not found.');
	}

	const api = createApiClient({ fetch, accessToken: locals.accessToken });

	return { details: streamData(loadAlbumDetails(api, params.id)) };
};
