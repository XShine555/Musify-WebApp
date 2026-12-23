import type { PageServerLoad } from '#route-types/(app)/albums';
import { createApiClient, requireSignedInUser } from '#lib/server/api';
import { streamData } from '#lib/server/stream';
import { isIllustrativeRequest } from '#lib/server/demo-session';
import { loadUserAlbums } from '#lib/server/albums';

export const load: PageServerLoad = async ({ locals, fetch, url }) => {
	if (isIllustrativeRequest(locals)) {
		return { albums: [] };
	}

	const user = requireSignedInUser(locals, url);
	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	const albums = loadUserAlbums(api, { userId: user.sub, ownerName: user.name || user.email });

	return { albums: streamData(albums) };
};
