import type { LayoutServerLoad } from '#route-types/(app)';

import { createApiClient } from '#lib/server/api';
import { isLayoutPreviewEnabled } from '#lib/server/config';
import { createLibraryLayoutFixture } from '#lib/server/library-layout-fixture';
import { layoutUser, createHomeLayoutFixture } from '#lib/server/home-layout-fixture';
import type { PlaylistSummary } from '#lib/data/playlists';
import { loadPlaylistLibrary } from '#lib/server/playlists';

export const load: LayoutServerLoad = async ({ locals, url, setHeaders, depends, fetch }) => {
	depends('app:playlists');
	const isIllustrative = isLayoutPreviewEnabled() && !locals.user;
	const user = isIllustrative ? { ...layoutUser } : locals.user;
	setHeaders({ 'Cache-Control': 'private, no-store' });
	const fixture = isIllustrative ? createHomeLayoutFixture() : null;
	let playlists: PlaylistSummary[] = [];
	if (isIllustrative) {
		playlists = createLibraryLayoutFixture();
	} else if (user) {
		playlists = await loadPlaylistLibrary(
			createApiClient({ fetch, accessToken: locals.accessToken }),
			user.sub
		);
	}

	return {
		user,
		isIllustrative,
		illustrativePlayback: fixture?.initialPlayback ?? null,
		playlists
	};
};
