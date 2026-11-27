import { error } from '@sveltejs/kit';
import type { PageServerLoad } from '#route-types/(app)/albums/[id]';

import { createApiClient } from '#lib/server/api';
import { loadAlbumDetails } from '#lib/server/albums';
import { isDemoMode } from '#lib/server/config';

export const load: PageServerLoad = async ({ locals, fetch, params }) => {
	// The illustrative preview has no real albums to open.
	if (isDemoMode() && !locals.user) {
		error(404, 'Album not found.');
	}

	const api = createApiClient({ fetch, accessToken: locals.accessToken });

	return await loadAlbumDetails(api, params.id);
};
