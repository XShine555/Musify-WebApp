import type { PageServerLoad } from '#route-types/(app)/admin/albums';
import { loadAdminAlbums, readAdminListQuery, requireAdminApi } from '#lib/server/admin';
import { streamData } from '#lib/server/stream';

export const load: PageServerLoad = async ({ locals, fetch, url }) => {
	// The page always starts at the top; later pages come from the API route as the reader scrolls.
	const query = { ...readAdminListQuery(url), pageNumber: 1 };
	const api = requireAdminApi({ locals, fetch });

	return { query, albums: streamData(loadAdminAlbums(api, query)) };
};
