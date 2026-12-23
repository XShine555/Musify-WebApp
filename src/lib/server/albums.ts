import { error } from '@sveltejs/kit';

import { toAlbumSummary } from '#lib/data/albums';
import { toCatalogTrack } from '#lib/data/tracks';
import { describeCollectionCover } from '#lib/data/playlists';
import { isUuid } from '#lib/data/ids';
import { MAX_DESCRIPTION_LENGTH_CHARACTERS, MAX_TITLE_LENGTH_CHARACTERS } from '#lib/data/limits';
import { parseCoverReservation, readCoverReservationRequest } from '#lib/server/cover-upload';
import { COLLECT_PAGE_SIZE_ITEMS, collectLibraryItems } from '#lib/server/library';
import { loadCompletedSongs } from '#lib/server/music';
import { convertItems } from '#lib/server/pagination';
import { unwrapApiResponse, type ApiClient } from '#lib/server/api-client';

export async function loadUserAlbums(
	api: ApiClient,
	options: { userId: string; ownerName: string; limit?: number }
) {
	const { userId, ownerName, limit } = options;
	const albums = await collectLibraryItems(
		async (pageNumber) =>
			unwrapApiResponse(
				await api.GET('/albums/users/{userId}', {
					params: {
						path: { userId },
						query: { pageNumber, pageSize: limit ?? COLLECT_PAGE_SIZE_ITEMS }
					},
					cache: 'no-store'
				})
			),
		{ limit }
	);
	try {
		return convertItems(albums, (album) => {
			if (album.ownerUserId !== userId) {
				throw new Error('Unexpected album owner.');
			}

			return toAlbumSummary(album, ownerName);
		});
	} catch {
		error(502, 'Musify returned invalid owned albums.');
	}
}

export async function reserveAlbumCover(api: ApiClient, value: unknown) {
	const request = readCoverReservationRequest(value, { describeCover: describeCollectionCover });
	const result = unwrapApiResponse(
		await api.POST('/albums/upload-picture', { body: request, cache: 'no-store' })
	);

	return parseCoverReservation(result, request.contentType);
}

export async function createAlbumWithTracks(api: ApiClient, userId: string, value: unknown) {
	if (!value || typeof value !== 'object') {
		error(400, 'Invalid album request.');
	}

	const request = value as {
		title: string;
		description: string | null;
		pictureIntentId: string;
		trackIds: string[];
	};
	if (
		typeof request.title !== 'string' ||
		!request.title.trim() ||
		request.title.trim().length > MAX_TITLE_LENGTH_CHARACTERS ||
		(request.description !== null &&
			(typeof request.description !== 'string' ||
				request.description.length > MAX_DESCRIPTION_LENGTH_CHARACTERS)) ||
		!isUuid(request.pictureIntentId) ||
		!Array.isArray(request.trackIds) ||
		!request.trackIds.every(isUuid) ||
		new Set(request.trackIds).size !== request.trackIds.length
	) {
		error(400, 'Invalid album details or songs.');
	}

	const completedSongs = await loadCompletedSongs(api, userId);
	const completedSongIds = new Set(completedSongs.map((song) => song.id));
	if (request.trackIds.some((id) => !completedSongIds.has(id))) {
		error(403, 'Only your completed uploaded songs can be added.');
	}

	const response = unwrapApiResponse(
		await api.POST('/albums', {
			body: {
				title: request.title.trim(),
				description: request.description?.trim() || null,
				pictureIntentId: request.pictureIntentId,
				releaseYear: null
			},
			cache: 'no-store'
		})
	);
	if (!isUuid(response?.id) || response.ownerUserId !== userId) {
		error(502, 'Musify returned an invalid created album.');
	}

	const failedTrackIds: string[] = [];
	for (const trackId of request.trackIds) {
		try {
			const result = await api.POST('/albums/{albumId}/tracks/{trackId}', {
				params: { path: { albumId: response.id, trackId } },
				cache: 'no-store'
			});
			if (!result.response.ok) {
				failedTrackIds.push(trackId);
			}
		} catch {
			failedTrackIds.push(trackId);
		}
	}

	return { albumId: response.id, failedTrackIds };
}

/** An album as any listener sees it: its details, owner and active songs. */
export async function loadAlbumDetails(api: ApiClient, albumId: string) {
	if (!isUuid(albumId)) {
		error(404, 'Album not found.');
	}

	const [response, tracks] = await Promise.all([
		api.GET('/albums/{id}', { params: { path: { id: albumId } }, cache: 'no-store' }),
		collectLibraryItems(async (pageNumber) =>
			unwrapApiResponse(
				await api.GET('/albums/{albumId}/tracks', {
					params: { path: { albumId }, query: { pageNumber, pageSize: COLLECT_PAGE_SIZE_ITEMS } },
					cache: 'no-store'
				})
			)
		)
	]);
	const album = unwrapApiResponse(response);

	if (album?.id !== albumId || typeof album.ownerUserId !== 'string' || !album.ownerUserId) {
		error(502, 'Musify returned a different album.');
	}

	const owner = unwrapApiResponse(
		await api.GET('/users/{id}', {
			params: { path: { id: album.ownerUserId } },
			cache: 'no-store'
		})
	);

	try {
		return {
			album: toAlbumSummary(album, typeof owner?.name === 'string' ? owner.name : ''),
			description: typeof album.description === 'string' ? album.description : null,
			tracks: convertItems(tracks, toCatalogTrack)
		};
	} catch {
		error(502, 'Musify returned an invalid album.');
	}
}
