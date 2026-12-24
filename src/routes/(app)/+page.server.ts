import { error } from '@sveltejs/kit';
import { dev } from '$app/env';

import type { PageServerLoad } from '#route-types/(app)';
import {
	formatWeeklyListeningStats,
	toFeaturedPlaylist,
	toMixCollection,
	toMixTracks,
	toPlaylistCollection
} from '#lib/data/home';
import { toCatalogTrack } from '#lib/data/tracks';
import { createApiClient } from '#lib/server/api';
import { streamData } from '#lib/server/stream';
import { loadHomeData } from '#lib/server/home';
import { convertItems } from '#lib/server/pagination';

// What Home shows when there is nothing to list: a signed-out visitor or a preview of the empty state.
const EMPTY_HOME = {
	stats: { newSongs: '0', listeningTime: '0h 0m', streak: '0 days' },
	recentTracks: [],
	featured: null,
	mixes: [],
	playlists: []
};

export const load: PageServerLoad = async ({ locals, url, fetch }) => {
	const { user, accessToken } = locals;
	const isEmptyPreview = dev && url.searchParams.get('homeState') === 'empty';

	if (!user || isEmptyPreview) {
		return { home: EMPTY_HOME };
	}

	const api = createApiClient({ fetch, accessToken });
	const toHomeContent = async () => {
		const home = await loadHomeData({ api, userId: user.sub });

		try {
			return {
				stats: formatWeeklyListeningStats(home.listeningStats),
				recentTracks: convertItems(home.recentTracks, toCatalogTrack),
				featured: home.featured && toFeaturedPlaylist(home.featured),
				mixes: convertItems(home.mixes, (mix) => ({
					...toMixCollection(mix),
					tracks: toMixTracks(mix)
				})),
				playlists: convertItems(home.playlists, toPlaylistCollection)
			};
		} catch (cause) {
			const detail = dev && cause instanceof Error ? ` ${cause.message}` : '';
			error(502, `The Home data is not valid.${detail}`);
		}
	};

	return { home: streamData(toHomeContent()) };
};
