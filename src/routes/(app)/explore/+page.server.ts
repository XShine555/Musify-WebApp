import type { PageServerLoad } from '#route-types/(app)/explore';

import { createApiClient } from '#lib/server/api';
import { GENRES } from '#lib/data/upload';
import { isLayoutPreviewEnabled } from '#lib/server/config';
import { genreLabel, loadExplore } from '#lib/server/explore';

export const load: PageServerLoad = async ({ locals, fetch }) => {
	if (isLayoutPreviewEnabled() && !locals.user) {
		return { genres: GENRES.map((genre) => ({ genre, label: genreLabel(genre) })) };
	}

	return { genres: await loadExplore(createApiClient({ fetch, accessToken: locals.accessToken })) };
};
