import type { PageServerLoad } from '#route-types/(app)/admin/playlists';
import { loadAdminPlaylists, readAdminListQuery, resolveAdminSource } from '#lib/server/admin';
import { streamData } from '#lib/server/stream';
import { createApiClient } from '#lib/server/api';

export const load: PageServerLoad = async ({ locals, fetch, url }) => {
	// The page always starts at the top; later pages come from the API route as the reader scrolls.
	const query = { ...readAdminListQuery(url), pageNumber: 1 };
	const source = resolveAdminSource(locals, () =>
		createApiClient({ fetch, accessToken: locals.accessToken })
	);

	return { query, playlists: streamData(loadAdminPlaylists(source, query)) };
};
