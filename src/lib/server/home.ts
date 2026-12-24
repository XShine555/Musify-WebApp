import { error } from '@sveltejs/kit';

import { unwrapApiResponse, type ApiClient } from '#lib/server/api-client';

const RECENT_TRACK_LIMIT = 10;
const MIX_LIMIT = 6;
const PLAYLIST_LIMIT = 3;

export async function loadHomeData(options: { api: ApiClient; userId: string }) {
	const { api, userId } = options;

	if (!userId.trim()) {
		error(401, 'An authenticated user is required to load Home.');
	}

	const [historyResponse, statsResponse, mixesResponse, playlistsResponse, featuredResponse] =
		await Promise.all([
			api.GET('/users/{id}/listening-history', {
				params: { path: { id: userId } },
				cache: 'no-store'
			}),
			api.GET('/users/{id}/listening-stats', {
				params: { path: { id: userId } },
				cache: 'no-store'
			}),
			api.GET('/mixes', { cache: 'no-store' }),
			api.GET('/playlists/users/{userId}', {
				params: { path: { userId }, query: { pageNumber: 1, pageSize: PLAYLIST_LIMIT } },
				cache: 'no-store'
			}),
			api.GET('/playlists/featured', { cache: 'no-store' })
		]);

	const history = unwrapApiResponse(historyResponse);
	const listeningStats = unwrapApiResponse(statsResponse);
	const mixes = unwrapApiResponse(mixesResponse);
	const playlists = unwrapApiResponse(playlistsResponse);
	// No playlist is featured until an administrator chooses one.
	const featured =
		featuredResponse.response.status === 404 ? null : unwrapApiResponse(featuredResponse);

	if (!Array.isArray(history) || !Array.isArray(mixes) || !Array.isArray(playlists?.items)) {
		error(502, 'Musify returned an invalid Home collection response.');
	}

	if (!listeningStats || typeof listeningStats !== 'object') {
		error(502, 'Musify returned an invalid listening statistics response.');
	}

	return {
		recentTracks: history.slice(0, RECENT_TRACK_LIMIT),
		listeningStats,
		mixes: mixes.slice(0, MIX_LIMIT),
		playlists: playlists.items.slice(0, PLAYLIST_LIMIT),
		featured
	};
}
