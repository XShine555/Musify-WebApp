import type { PageServerLoad } from '#route-types/(app)/admin/songs';
import {
	loadAdminGenreOptions,
	loadAdminSongs,
	loadAdminUserOption,
	readAdminSongQuery,
	resolveAdminSource
} from '#lib/server/admin';
import { createApiClient } from '#lib/server/api';
import { streamData } from '#lib/server/stream';

export const load: PageServerLoad = async ({ locals, fetch, url }) => {
	// The page always starts at the top; later pages come from the API route as the reader scrolls.
	const query = { ...readAdminSongQuery(url), pageNumber: 1 };
	const source = resolveAdminSource(locals, () =>
		createApiClient({ fetch, accessToken: locals.accessToken })
	);

	return {
		query,
		songs: streamData(loadAdminSongs(source, query)),
		owners: streamData(
			Promise.all(query.ownerUserIds.map((userId) => loadAdminUserOption(source, userId)))
		),
		genreOptions: streamData(loadAdminGenreOptions(source))
	};
};
