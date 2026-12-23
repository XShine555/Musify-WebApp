import type { RequestHandler } from '#route-types/api/music';
import { createApiClient } from '#lib/server/api';
import { privateJson, requireUser } from '#lib/server/endpoint';
import { loadUserMusicPage, readUserMusicFilters } from '#lib/server/music';

export const GET: RequestHandler = async ({ locals, fetch, url }) => {
	const user = requireUser(locals, 'Sign in to see your songs.');
	const filters = readUserMusicFilters(url);
	const api = createApiClient({ fetch, accessToken: locals.accessToken });

	return privateJson(await loadUserMusicPage(api, user.sub, filters));
};
