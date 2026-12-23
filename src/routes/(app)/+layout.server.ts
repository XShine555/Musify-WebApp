import { dev } from '$app/env';

import type { LayoutServerLoad } from '#route-types/(app)';
import { SIDEBAR_COLLAPSED_VALUE, SIDEBAR_COOKIE } from '#lib/layout/sidebar';
import { createApiClient } from '#lib/server/api';
import { isDemoMode } from '#lib/server/config';
import { loadUserPlaylists } from '#lib/server/playlists';
import { streamData } from '#lib/server/stream';
import { readTheme } from '#lib/server/theme';

export const load: LayoutServerLoad = async ({
	locals,
	url,
	cookies,
	setHeaders,
	depends,
	fetch
}) => {
	depends('app:playlists');
	setHeaders({ 'Cache-Control': 'private, no-store' });

	const { user, accessToken, isAdministrator } = locals;
	const demoCatalog = dev && isDemoMode() ? await import('#lib/server/demo-catalog') : null;

	return {
		user,
		isAdministrator,
		/** Set only in the development demo, whose player shows sample music and never plays it. */
		demoPlayback: demoCatalog?.INITIAL_PLAYBACK ?? null,
		playlists: user
			? streamData(loadUserPlaylists(createApiClient({ fetch, accessToken }), { userId: user.sub }))
			: [],
		theme: readTheme({ url, cookies }),
		isSidebarCollapsed: cookies.get(SIDEBAR_COOKIE) === SIDEBAR_COLLAPSED_VALUE
	};
};
