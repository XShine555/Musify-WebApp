import type { LayoutServerLoad } from '#route-types/(app)';
import { createApiClient } from '#lib/server/api';
import { streamData } from '#lib/server/stream';
import { isIllustrativeRequest, isSignedOutDemo } from '#lib/server/demo-session';
import { createLibraryLayoutFixture } from '#lib/server/library-layout-fixture';
import { layoutUser, createHomeLayoutFixture } from '#lib/server/home-layout-fixture';
import { SIDEBAR_COLLAPSED_VALUE, SIDEBAR_COOKIE } from '#lib/layout/sidebar';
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
	const isIllustrative = isIllustrativeRequest(locals);
	let user = locals.user;

	if (isIllustrative) {
		user = isSignedOutDemo({ url, cookies }) ? null : { ...layoutUser };
	}

	setHeaders({ 'Cache-Control': 'private, no-store' });
	const fixture = isIllustrative ? createHomeLayoutFixture() : null;
	let playlists: PlaylistSummary[] | Promise<PlaylistSummary[]> = [];
	if (isIllustrative) {
		playlists = createLibraryLayoutFixture();
	} else if (user) {
		const api = createApiClient({ fetch, accessToken: locals.accessToken });
		playlists = streamData(loadPlaylistLibrary(api, { userId: user.sub }));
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
