import { error } from '@sveltejs/kit';
import { dev } from '$app/env';
import type { PageServerLoad } from '#route-types/(app)';

import {
	formatWeeklyListeningStats,
	toMixCollection,
	toMixTracks,
	toPlaylistCollection
} from '#lib/data/home';
import { toCatalogTrack } from '#lib/data/tracks';
import { createApiClient } from '#lib/server/api';
import { loadHomeData } from '#lib/server/home';
import { isDemoMode } from '#lib/server/config';
import { isSignedOutDemo } from '#lib/server/demo-session';
import { createHomeLayoutFixture } from '#lib/server/home-layout-fixture';

export const load: PageServerLoad = async ({ locals, url, cookies, fetch }) => {
	const isNoLoginPreview =
		url.searchParams.get('homeState') === 'no-login' ||
		(!locals.user && isSignedOutDemo({ url, cookies }));

	if (dev && isNoLoginPreview) {
		const home = createHomeLayoutFixture();

		return {
			home: {
				...home,
				stats: { newSongs: '0', listeningTime: '0h 0m', streak: '0 days' },
				recentTracks: [],
				mixes: [],
				playlists: [],
				featured: null,
				initialPlayback: null
			}
		};
	}

	if (dev && url.searchParams.get('homeState') === 'empty') {
		return {
			home: {
				...createHomeLayoutFixture(),
				stats: { newSongs: '0', listeningTime: '0h 0m', streak: '0 days' },
				recentTracks: [],
				mixes: [],
				playlists: [],
				featured: null,
				initialPlayback: null
			}
		};
	}

	if (isDemoMode() && !locals.user) {
		return { home: createHomeLayoutFixture() };
	}

	if (!locals.user) {
		return {
			home: {
				featured: null,
				initialPlayback: null,
				stats: { newSongs: '0', listeningTime: '0h 0m', streak: '0 days' },
				recentTracks: [],
				mixes: [],
				playlists: []
			}
		};
	}

	const user = locals.user;
	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	const home = await loadHomeData({ api, userId: user.sub });

	try {
		return {
			home: {
				featured: isDemoMode() ? createHomeLayoutFixture().featured : null,
				initialPlayback: null,
				stats: formatWeeklyListeningStats(home.listeningStats),
				recentTracks: home.recentTracks.map(toCatalogTrack),
				mixes: home.mixes.map((mix) => ({ ...toMixCollection(mix), tracks: toMixTracks(mix) })),
				playlists: home.playlists.map(toPlaylistCollection)
			}
		};
	} catch (cause) {
		const detail = dev && cause instanceof Error ? ` ${cause.message}` : '';
		error(502, `Los datos de Home no son válidos.${detail}`);
	}
};
