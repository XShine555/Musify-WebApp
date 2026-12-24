import { error } from '@sveltejs/kit';

import { toAlbumSummary } from '#lib/data/albums';
import { isListOf, isRecord } from '#lib/data/guards';
import { toCatalogTrack } from '#lib/data/tracks';
import { describeCollectionCover } from '#lib/data/playlists';
import { isUuid } from '#lib/data/ids';
import { MAX_DESCRIPTION_LENGTH_CHARACTERS, MAX_TITLE_LENGTH_CHARACTERS } from '#lib/data/limits';
import { parseCoverReservation, readCoverReservationRequest } from '#lib/server/cover-upload';
import { toUpstreamStatus } from '#lib/server/endpoint';
import { COLLECT_PAGE_SIZE_ITEMS, collectLibraryItems } from '#lib/server/library';
import { loadCompletedSongs } from '#lib/server/music';
import { convertItems } from '#lib/server/pagination';
import { unwrapApiResponse, type ApiClient } from '#lib/server/api-client';

export async function loadUserAlbums(api: ApiClient, options: { userId: string; limit?: number }) {
	const { userId, limit } = options;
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

			return toAlbumSummary(album);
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

function readAlbumDetails(value: unknown) {
	if (
		!isRecord(value) ||
		typeof value.title !== 'string' ||
		!value.title.trim() ||
		value.title.trim().length > MAX_TITLE_LENGTH_CHARACTERS ||
		(value.description !== null &&
			(typeof value.description !== 'string' ||
				value.description.length > MAX_DESCRIPTION_LENGTH_CHARACTERS)) ||
		!isListOf(isUuid)(value.trackIds) ||
		new Set(value.trackIds).size !== value.trackIds.length
	) {
		error(400, 'Invalid album details or songs.');
	}

	return {
		title: value.title.trim(),
		description: value.description?.trim() || null,
		trackIds: value.trackIds
	};
}

function readPictureIntentId(value: unknown): string {
	if (!isUuid(value)) {
		error(400, 'Invalid album cover.');
	}

	return value;
}

async function requireCompletedSongs(api: ApiClient, userId: string, trackIds: readonly string[]) {
	if (trackIds.length === 0) {
		return;
	}

	const completedSongs = await loadCompletedSongs(api, userId);
	const completedSongIds = new Set(completedSongs.map((song) => song.id));

	if (trackIds.some((id) => !completedSongIds.has(id))) {
		error(403, 'Only your completed uploaded songs can be added.');
	}
}

/** The API changes one song per request, so some of them may fail; returns the ones that did. */
async function changeAlbumTracks(
	api: ApiClient,
	albumId: string,
	changes: { addedTrackIds: readonly string[]; removedTrackIds: readonly string[] }
): Promise<string[]> {
	const failedTrackIds: string[] = [];
	const operations = [
		...changes.removedTrackIds.map((trackId) => ({ trackId, change: api.DELETE })),
		...changes.addedTrackIds.map((trackId) => ({ trackId, change: api.POST }))
	];

	for (const { trackId, change } of operations) {
		try {
			const result = await change('/albums/{albumId}/tracks/{trackId}', {
				params: { path: { albumId, trackId } },
				cache: 'no-store'
			});

			if (!result.response.ok) {
				failedTrackIds.push(trackId);
			}
		} catch {
			failedTrackIds.push(trackId);
		}
	}

	return failedTrackIds;
}

export async function createAlbumWithTracks(api: ApiClient, userId: string, value: unknown) {
	const { title, description, trackIds } = readAlbumDetails(value);
	const pictureIntentId = readPictureIntentId(isRecord(value) ? value.pictureIntentId : null);

	await requireCompletedSongs(api, userId, trackIds);

	const response = unwrapApiResponse(
		await api.POST('/albums', {
			body: { title, description, pictureIntentId, releaseYear: null },
			cache: 'no-store'
		})
	);
	if (!isUuid(response?.id) || response.ownerUserId !== userId) {
		error(502, 'Musify returned an invalid created album.');
	}

	return {
		albumId: response.id,
		failedTrackIds: await changeAlbumTracks(api, response.id, {
			addedTrackIds: trackIds,
			removedTrackIds: []
		})
	};
}

/** Saves the details of an album and adds and takes out songs until it holds the given ones. */
export async function changeAlbumWithTracks(
	api: ApiClient,
	options: { userId: string; albumId: string; value: unknown }
) {
	const { userId, albumId, value } = options;
	const { title, description, trackIds } = readAlbumDetails(value);
	const { album, tracks } = await loadAlbumWithTracks(api, albumId);
	const currentTrackIds = tracks.map((track) => track.id);
	const addedTrackIds = trackIds.filter((id) => !currentTrackIds.includes(id));

	await requireCompletedSongs(api, userId, addedTrackIds);

	// The form has no release year, and the change replaces every field, so the current one is kept.
	unwrapApiResponse(
		await api.PUT('/albums/{albumId}', {
			params: { path: { albumId } },
			body: { title, description, releaseYear: album.releaseYear },
			cache: 'no-store'
		})
	);

	return {
		albumId,
		failedTrackIds: await changeAlbumTracks(api, albumId, {
			addedTrackIds,
			removedTrackIds: currentTrackIds.filter((id) => !trackIds.includes(id))
		})
	};
}

export async function changeAlbumImage(api: ApiClient, albumId: string, value: unknown) {
	const imageIntentId = readPictureIntentId(isRecord(value) ? value.imageIntentId : null);
	const changed = unwrapApiResponse(
		await api.PATCH('/albums/{albumId}/image', {
			params: { path: { albumId: requireAlbumId(albumId) } },
			body: { imageIntentId },
			cache: 'no-store'
		})
	);

	return { id: changed.id };
}

export async function deleteAlbum(api: ApiClient, albumId: string, signal?: AbortSignal) {
	const result = await api.DELETE('/albums/{albumId}', {
		params: { path: { albumId: requireAlbumId(albumId) } },
		cache: 'no-store',
		signal
	});

	if (result.response.status !== 204) {
		error(toUpstreamStatus(result.response.status), 'The album could not be deleted.');
	}
}

function requireAlbumId(albumId: string): string {
	if (!isUuid(albumId)) {
		error(404, 'Album not found.');
	}

	return albumId;
}

async function loadAlbumWithTracks(api: ApiClient, albumId: string) {
	requireAlbumId(albumId);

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

	if (album?.id !== albumId) {
		error(502, 'Musify returned a different album.');
	}

	return { album, tracks };
}

/** An album as any listener sees it: its details, owner and active songs. */
export async function loadAlbumDetails(api: ApiClient, albumId: string) {
	const { album, tracks } = await loadAlbumWithTracks(api, albumId);

	try {
		return {
			album: toAlbumSummary(album),
			description: typeof album.description === 'string' ? album.description : null,
			tracks: convertItems(tracks, toCatalogTrack)
		};
	} catch {
		error(502, 'Musify returned an invalid album.');
	}
}
