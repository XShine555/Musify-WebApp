import type { LayoutServerLoad } from '#route-types/(app)';

import { createApiClient } from '#lib/server/api';
import { isDemoMode } from '#lib/server/config';
import { isSignedOutDemo } from '#lib/server/demo-session';
import { createLibraryLayoutFixture } from '#lib/server/library-layout-fixture';
import { layoutUser, createHomeLayoutFixture } from '#lib/server/home-layout-fixture';
import { SIDEBAR_COLLAPSED_VALUE, SIDEBAR_COOKIE } from '#lib/data/sidebar';
import type { PlaylistSummary } from '#lib/data/playlists';
import { createNotificationsLayoutFixture } from '#lib/server/notifications-layout-fixture';
import { loadPlaylistLibrary } from '#lib/server/playlists';

export const load: LayoutServerLoad = async ({
	locals,
	url,
	cookies,
	setHeaders,
	depends,
	fetch
}) => {
	depends('app:playlists');
	const isIllustrative = isDemoMode() && !locals.user;
	let user = locals.user;

	if (isIllustrative) {
		user = isSignedOutDemo({ url, cookies }) ? null : { ...layoutUser };
	}

	setHeaders({ 'Cache-Control': 'private, no-store' });
	const fixture = isIllustrative ? createHomeLayoutFixture() : null;
	let playlists: PlaylistSummary[] = [];
	if (isIllustrative) {
		playlists = createLibraryLayoutFixture();
	} else if (user) {
		const api = createApiClient({ fetch, accessToken: locals.accessToken });
		playlists = await loadPlaylistLibrary(api, user.sub);
	}

	return {
		user,
		isIllustrative,
		// The demo preview keeps showing the illustrative administration area.
		isAdministrator: isIllustrative || locals.isAdministrator,
		illustrativePlayback: fixture?.initialPlayback ?? null,
		playlists,
		illustrativeNotifications: isIllustrative ? createNotificationsLayoutFixture(Date.now()) : [],
		isSidebarCollapsed: cookies.get(SIDEBAR_COOKIE) === SIDEBAR_COLLAPSED_VALUE
	};
};
