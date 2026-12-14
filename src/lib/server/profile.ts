import { error } from '@sveltejs/kit';

import { isNonnegativeInteger } from '#lib/data/guards';
import { isApiUserId } from '#lib/data/ids';
import { loadUserAlbums } from '#lib/server/albums';
import { unwrapApiResponse, type ApiClient } from '#lib/server/api-client';
import { toUpstreamStatus } from '#lib/server/endpoint';
import { loadUserMusic } from '#lib/server/music';
import { loadPlaylistLibrary } from '#lib/server/playlists';

function validateUserId(userId: string) {
	if (!isApiUserId(userId)) {
		error(400, 'Invalid user ID.');
	}
}

export async function loadProfile(api: ApiClient, userId: string, viewerId: string | null) {
	validateUserId(userId);
	const user = unwrapApiResponse(
		await api.GET('/users/{id}/profile', { params: { path: { id: userId } }, cache: 'no-store' })
	);
	if (
		user?.id !== userId ||
		typeof user.name !== 'string' ||
		!user.name.trim() ||
		typeof user.isFollowing !== 'boolean' ||
		[user.followersCount, user.followingCount].some((count) => !isNonnegativeInteger(count))
	) {
		error(502, 'Musify returned an invalid profile.');
	}

	const [playlists, songs, albums] = await Promise.all([
		loadPlaylistLibrary(api, { userId, onlyPublic: userId !== viewerId }),
		loadUserMusic(api, userId),
		loadUserAlbums(api, userId, user.name)
	]);

	return {
		user,
		playlists: playlists.slice(0, 5),
		tracks: songs.filter((track) => track.audioStatus === 'Completed').slice(0, 4),
		albums: albums.slice(0, 4)
	};
}

export async function setFollowing(
	api: ApiClient,
	options: { viewerId: string; userId: string; following: boolean }
) {
	const { viewerId, userId, following } = options;

	validateUserId(userId);
	if (viewerId === userId) {
		error(400, 'You cannot follow yourself.');
	}

	const request = { params: { path: { id: userId } }, cache: 'no-store' as RequestCache };
	const result = following
		? await api.POST('/users/{id}/follow', request)
		: await api.DELETE('/users/{id}/follow', request);
	if (result.response.status !== 204) {
		error(toUpstreamStatus(result.response.status), 'The follow operation failed.');
	}
}
