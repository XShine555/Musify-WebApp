import type { PageServerLoad } from '#route-types/(app)/upload';

import { createApiClient, requireUser } from '#lib/server/api';
import { isLayoutPreviewEnabled } from '#lib/server/config';
import { loadUploadGenres } from '#lib/server/upload';
import type { GenreOption } from '#lib/data/upload';

export const load: PageServerLoad = async ({ locals, url, fetch }) => {
	if (isLayoutPreviewEnabled() && !locals.user) {
		const genres: GenreOption[] = [
			{ genre: 'Indie', incompatibleWith: [] },
			{ genre: 'Ambient', incompatibleWith: ['Rock'] },
			{ genre: 'Rock', incompatibleWith: ['Ambient'] },
			{ genre: 'Pop', incompatibleWith: [] },
			{ genre: 'Electronic', incompatibleWith: [] },
			{ genre: 'Lofi', incompatibleWith: [] },
			{ genre: 'HipHop', incompatibleWith: [] }
		];

		return { upload: { genres } };
	}

	requireUser(locals, url);
	const api = createApiClient({ fetch, accessToken: locals.accessToken });

	return { upload: { genres: await loadUploadGenres(api) } };
};
