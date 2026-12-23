import type { PageServerLoad } from '#route-types/(app)/admin/songs';
import {
	loadAdminSongs,
	loadAdminUserOption,
	readAdminSongQuery,
	requireAdminApi
} from '#lib/server/admin';
import { streamData } from '#lib/server/stream';
import { loadUploadGenres } from '#lib/server/upload';

export const load: PageServerLoad = async ({ locals, fetch, url }) => {
	// The page always starts at the top; later pages come from the API route as the reader scrolls.
	const query = { ...readAdminSongQuery(url), pageNumber: 1 };
	const api = requireAdminApi({ locals, fetch });

	return {
		query,
		songs: streamData(loadAdminSongs(api, query)),
		owners: streamData(
			Promise.all(query.ownerUserIds.map((userId) => loadAdminUserOption(api, userId)))
		),
		genreOptions: streamData(loadUploadGenres(api))
	};
};
