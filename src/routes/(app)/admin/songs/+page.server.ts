import type { PageServerLoad } from '#route-types/(app)/admin/songs';

import {
	loadAdminSongs,
	loadAdminUserOption,
	readAdminSongQuery,
	resolveAdminSource
} from '#lib/server/admin';
import { createApiClient } from '#lib/server/api';

export const load: PageServerLoad = async ({ locals, fetch, url }) => {
	// The page always starts at the top; later pages come from the API route as the reader scrolls.
	const query = { ...readAdminSongQuery(url), pageNumber: 1 };
	const source = resolveAdminSource(locals, () =>
		createApiClient({ fetch, accessToken: locals.accessToken })
	);
	const [songs, owners] = await Promise.all([
		loadAdminSongs(source, query),
		Promise.all(query.ownerUserIds.map((userId) => loadAdminUserOption(source, userId)))
	]);

	return { query, songs, owners };
};
