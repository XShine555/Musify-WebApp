import { json } from '@sveltejs/kit';

import type { RequestHandler } from '#route-types/api/music';
import { createApiClient } from '#lib/server/api';
import { isIllustrativeRequest } from '#lib/server/demo-session';
import { privateJson, requireUser } from '#lib/server/endpoint';
import { loadUserMusicPage, pageUserMusicFixture, readUserMusicFilters } from '#lib/server/music';

export const GET: RequestHandler = async ({ locals, fetch, url }) => {
	const filters = readUserMusicFilters(url);

	if (isIllustrativeRequest(locals)) {
		return json(pageUserMusicFixture(filters), { headers: { 'Cache-Control': 'no-store' } });
	}

	const user = requireUser(locals, 'Sign in to see your songs.');
	const api = createApiClient({ fetch, accessToken: locals.accessToken });

	return privateJson(await loadUserMusicPage(api, user.sub, filters));
};
