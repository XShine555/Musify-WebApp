import type { PageServerLoad } from '#route-types/(app)/albums/[id]';
import { createApiClient } from '#lib/server/api';
import { streamData } from '#lib/server/stream';
import { loadAlbumDetails } from '#lib/server/albums';

export const load: PageServerLoad = async ({ locals, fetch, params }) => {
	const api = createApiClient({ fetch, accessToken: locals.accessToken });

	return { details: streamData(loadAlbumDetails(api, params.id)) };
};
