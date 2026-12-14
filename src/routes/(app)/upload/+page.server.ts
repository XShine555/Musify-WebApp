import type { PageServerLoad } from '#route-types/(app)/upload';
import { createApiClient, requireSignedInUser } from '#lib/server/api';
import { streamData } from '#lib/server/stream';
import { isIllustrativeRequest } from '#lib/server/demo-session';
import { loadUploadGenres } from '#lib/server/upload';
import type { GenreOption } from '#lib/data/upload';

export const load: PageServerLoad = async ({ locals, url, fetch }) => {
	if (isIllustrativeRequest(locals)) {
		const genres: GenreOption[] = [
			{ genre: 'Indie', incompatibleWith: [] },
			{ genre: 'Ambient', incompatibleWith: ['Rock'] },
			{ genre: 'Rock', incompatibleWith: ['Ambient'] },
			{ genre: 'Pop', incompatibleWith: [] },
			{ genre: 'Electronic', incompatibleWith: [] },
			{ genre: 'Lofi', incompatibleWith: [] },
			{ genre: 'HipHop', incompatibleWith: [] }
		];

		return { genres };
	}

	requireSignedInUser(locals, url);
	const api = createApiClient({ fetch, accessToken: locals.accessToken });

	return { genres: streamData(loadUploadGenres(api)) };
};
