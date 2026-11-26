import { error } from '@sveltejs/kit';

import type { components } from '#lib/api/schema';
import { toManagedTrack } from '#lib/data/music';
import { collectLibraryItems } from '#lib/server/library';
import { unwrapApiResponse, type createTypedApiClient } from '#lib/server/api-client';

type ApiClient = ReturnType<typeof createTypedApiClient>;
type TrackPage = components['schemas']['PaginatedResponseOfUserTrackApplicationResponse'];

export async function loadUserMusic(api: ApiClient, userId: string) {
	const tracks = await collectLibraryItems(async (pageNumber): Promise<TrackPage> =>
		unwrapApiResponse(
			await api.GET('/tracks/users/{userId}', {
				params: { path: { userId }, query: { pageNumber, pageSize: 100 } },
				cache: 'no-store'
			})
		)
	);

	try {
		if (tracks.some((track) => typeof track?.ownerUserId !== 'string' || !track.ownerUserId)) {
			throw new Error('Missing song owner.');
		}

		// This endpoint lists user associations, which can include someone else's songs.
		return tracks.filter((track) => track.ownerUserId === userId).map(toManagedTrack);
	} catch {
		error(502, 'Musify returned invalid uploaded songs.');
	}
}

export async function loadCreatedSongs(api: ApiClient, userId: string) {
	if (!/^[1-9]\d{0,18}$/.test(userId) || BigInt(userId) > 9223372036854775807n) {
		error(400, 'Invalid creator ID.');
	}

	const [creator, tracks] = await Promise.all([
		api
			.GET('/users/{id}', { params: { path: { id: userId } }, cache: 'no-store' })
			.then(unwrapApiResponse),
		loadUserMusic(api, userId)
	]);

	if (creator?.id !== userId || typeof creator.name !== 'string' || !creator.name.trim()) {
		error(502, 'Musify returned an invalid song creator.');
	}

	return {
		creatorName: creator.name,
		tracks: tracks.filter((track) => track.audioStatus === 'Completed')
	};
}
