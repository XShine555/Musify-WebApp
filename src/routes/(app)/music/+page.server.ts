import { loadUploadGenres } from '#lib/server/upload';
import { streamData } from '#lib/server/stream';
import type { PageServerLoad } from '#route-types/(app)/music';
import { createApiClient, requireSignedInUser } from '#lib/server/api';
import { loadUserMusicPage, readUserMusicFilters } from '#lib/server/music';

export const load: PageServerLoad = async ({ locals, fetch, url, depends }) => {
	depends('app:music');

	// The page always starts at the top; later pages come from /api/music as the reader scrolls.
	const filters = { ...readUserMusicFilters(url), pageNumber: 1 };

	const user = requireSignedInUser(locals, url);
	const api = createApiClient({ fetch, accessToken: locals.accessToken });

	return {
		filters,
		music: streamData(loadUserMusicPage(api, user.sub, filters)),
		genres: streamData(loadUploadGenres(api))
	};
};
