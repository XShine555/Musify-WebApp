import { GENRES } from '#lib/data/upload';
import { loadUploadGenres } from '#lib/server/upload';
import type { PageServerLoad } from '#route-types/(app)/music';

import { createApiClient, requireUser } from '#lib/server/api';
import { isDemoMode } from '#lib/server/config';
import { loadUserMusicPage, pageUserMusicFixture, readUserMusicFilters } from '#lib/server/music';

export const load: PageServerLoad = async ({ locals, fetch, url, depends }) => {
	depends('app:music');

	// The page always starts at the top; later pages come from /api/music as the reader scrolls.
	const filters = { ...readUserMusicFilters(url), pageNumber: 1 };

	if (isDemoMode() && !locals.user) {
		return {
			filters,
			music: pageUserMusicFixture(filters),
			genres: GENRES.map((genre) => ({ genre, incompatibleWith: [] }))
		};
	}

	const user = requireUser(locals, url);
	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	const [music, genres] = await Promise.all([
		loadUserMusicPage(api, user.sub, filters),
		loadUploadGenres(api)
	]);

	return { filters, music, genres };
};
