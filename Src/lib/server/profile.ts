import { error } from '@sveltejs/kit';

import { loadUserAlbums } from '#lib/server/albums';
import { loadUserMusic } from '#lib/server/music';
import { loadPlaylistLibrary } from '#lib/server/playlists';
import { unwrapApiResponse, type createTypedApiClient } from '#lib/server/api-client';

type ApiClient = ReturnType<typeof createTypedApiClient>;

export function validateUserId(userId: string) {
	if (!/^[1-9]\d{0,18}$/.test(userId) || BigInt(userId) > 9223372036854775807n) {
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
		[user.followersCount, user.followingCount].some(
			(count) =>
				(typeof count !== 'number' && typeof count !== 'string') ||
				!String(count).trim() ||
				!Number.isSafeInteger(Number(count)) ||
				Number(count) < 0
		)
	) {
		error(502, 'Musify returned an invalid profile.');
	}

	const [playlists, songs, albums] = await Promise.all([
		loadPlaylistLibrary(api, userId, userId !== viewerId),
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
	viewerId: string,
	userId: string,
	following: boolean
) {
	validateUserId(userId);
	if (viewerId === userId) {
		error(400, 'You cannot follow yourself.');
	}

	const options = { params: { path: { id: userId } }, cache: 'no-store' as RequestCache };
	const result = following
		? await api.POST('/users/{id}/follow', options)
		: await api.DELETE('/users/{id}/follow', options);
	if (result.response.status !== 204) {
		error(
			result.response.status >= 400 ? result.response.status : 502,
			'The follow operation failed.'
		);
	}
}
