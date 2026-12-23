import type { PageServerLoad } from '#route-types/(app)/upload';
import { createApiClient, requireSignedInUser } from '#lib/server/api';
import { streamData } from '#lib/server/stream';
import { loadUploadGenres } from '#lib/server/upload';

export const load: PageServerLoad = async ({ locals, url, fetch }) => {
	requireSignedInUser(locals, url);
	const api = createApiClient({ fetch, accessToken: locals.accessToken });

	return { genres: streamData(loadUploadGenres(api)) };
};
