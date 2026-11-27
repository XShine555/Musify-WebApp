import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from '#route-types/api/music';

import { createApiClient } from '#lib/server/api';
import { isDemoMode } from '#lib/server/config';
import { loadUserMusicPage, pageUserMusicFixture, readUserMusicFilters } from '#lib/server/music';

export const GET: RequestHandler = async ({ locals, fetch, url }) => {
	const filters = readUserMusicFilters(url);

	if (isDemoMode() && !locals.user) {
		return json(pageUserMusicFixture(filters), { headers: { 'Cache-Control': 'no-store' } });
	}

	if (!locals.user) {
		error(401, 'Sign in to see your songs.');
	}

	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	const music = await loadUserMusicPage(api, locals.user.sub, filters);

	return json(music, { headers: { 'Cache-Control': 'private, no-store' } });
};
