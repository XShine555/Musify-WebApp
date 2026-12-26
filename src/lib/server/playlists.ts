import { error } from '@sveltejs/kit';

import type { components } from '#lib/api/schema';
import { describeCollectionCover, toPlaylist, validatePlaylistMetadata } from '#lib/data/playlists';
import type { Playlist } from '#lib/data/playlists';
import { isUuid } from '#lib/data/ids';
import { unwrapApiResponse, type ApiClient } from '#lib/server/api-client';
import { parseCoverReservation, readCoverReservationRequest } from '#lib/server/cover-upload';
import { toUpstreamStatus } from '#lib/server/endpoint';
import {
	COLLECT_PAGE_SIZE_ITEMS,
	collectLibraryItems,
	loadPlaylistTracks
} from '#lib/server/library';
import { convertItems } from '#lib/server/pagination';

type ApiPlaylist = components['schemas']['PlayListResponse'];

function readPlaylist(value: ApiPlaylist): Playlist {
	try {
		return toPlaylist(value);
	} catch {
		error(502, 'Musify returned an invalid playlist.');
	}
}

/** The playlists a user owns or co-authors; `role` tells them apart for the viewer. */
export async function loadUserPlaylists(
	api: ApiClient,
	options: { userId: string; onlyPublic?: boolean; limit?: number }
): Promise<Playlist[]> {
	const { userId, onlyPublic = false, limit } = options;
	const items = await collectLibraryItems(
		async (pageNumber) =>
			unwrapApiResponse(
				await api.GET('/playlists/users/{userId}', {
					params: {
						path: { userId },
						query: {
							pageNumber,
							pageSize: limit ?? COLLECT_PAGE_SIZE_ITEMS,
							...(onlyPublic ? { onlyPublic: true } : {})
						}
					},
					cache: 'no-store'
				})
			),
		{ limit, accept: (playlist) => !onlyPublic || playlist.visibility === 'Public' }
	);
	const playlists = convertItems(items, readPlaylist);

	if (new Set(playlists.map((playlist) => playlist.id)).size !== playlists.length) {
		error(502, 'Musify returned duplicate library playlists.');
	}

	return playlists;
}

export async function loadPlaylistDetails(api: ApiClient, playlistId: string) {
	if (!isUuid(playlistId)) {
		error(404, 'Playlist not found.');
	}

	const [response, tracks] = await Promise.all([
		api.GET('/playlists/{id}', { params: { path: { id: playlistId } }, cache: 'no-store' }),
		loadPlaylistTracks(api, playlistId)
	]);
	const playlist = readPlaylist(unwrapApiResponse(response));

	if (playlist.id !== playlistId) {
		error(502, 'Musify returned a different playlist.');
	}

	return { playlist, tracks };
}

function readDetails(value: unknown) {
	if (!value || typeof value !== 'object') {
		error(400, 'Invalid playlist details.');
	}

	const request = value as Partial<Playlist>;

	if (
		typeof request.name !== 'string' ||
		(request.description !== null && typeof request.description !== 'string') ||
		(request.visibility !== 'Private' && request.visibility !== 'Public')
	) {
		error(400, 'Invalid playlist details.');
	}

	try {
		validatePlaylistMetadata(request.name, request.description);
	} catch (failure) {
		error(400, failure instanceof Error ? failure.message : 'Invalid playlist details.');
	}

	return {
		name: request.name.trim(),
		description: request.description?.trim() || null,
		visibility: request.visibility as Playlist['visibility']
	};
}

function readImageIntentId(value: unknown) {
	const request = value && typeof value === 'object' ? (value as { imageIntentId?: unknown }) : {};

	if (!isUuid(request.imageIntentId)) {
		error(400, 'Invalid playlist cover.');
	}

	return request.imageIntentId;
}

function readMetadata(value: unknown) {
	const details = readDetails(value);
	const request = value as { pictureIntentId?: unknown };

	if (request.pictureIntentId !== null && !isUuid(request.pictureIntentId)) {
		error(400, 'Invalid playlist details.');
	}

	return { ...details, pictureIntentId: request.pictureIntentId };
}

export async function createPlaylist(api: ApiClient, value: unknown) {
	const body = readMetadata(value);

	return readPlaylist(unwrapApiResponse(await api.POST('/playlists', { body, cache: 'no-store' })));
}

export async function changePlaylist(api: ApiClient, playlistId: string, value: unknown) {
	if (!isUuid(playlistId)) {
		error(400, 'Invalid playlist ID.');
	}

	const details = readDetails(value);
	// The change contract replaces every editable field, so each call sends the full metadata.
	const response = unwrapApiResponse(
		await api.PUT('/playlists/{playlistId}', {
			params: { path: { playlistId } },
			cache: 'no-store',
			body: details
		})
	);

	return readChangedPlaylist(response, playlistId);
}

export async function changePlaylistImage(api: ApiClient, playlistId: string, value: unknown) {
	if (!isUuid(playlistId)) {
		error(400, 'Invalid playlist ID.');
	}

	const imageIntentId = readImageIntentId(value);
	const response = unwrapApiResponse(
		await api.PATCH('/playlists/{playlistId}/image', {
			params: { path: { playlistId } },
			cache: 'no-store',
			body: { imageIntentId }
		})
	);

	return readChangedPlaylist(response, playlistId);
}

function readChangedPlaylist(response: ApiPlaylist, playlistId: string) {
	const changed = readPlaylist(response);

	if (changed.id !== playlistId) {
		error(502, 'Musify returned a different updated playlist.');
	}

	return changed;
}

export async function deletePlaylist(api: ApiClient, playlistId: string, signal?: AbortSignal) {
	if (!isUuid(playlistId)) {
		error(400, 'Invalid playlist ID.');
	}

	const result = await api.DELETE('/playlists/{playlistId}', {
		params: { path: { playlistId } },
		cache: 'no-store',
		signal
	});

	if (result.response.status !== 204) {
		error(toUpstreamStatus(result.response.status), 'The playlist could not be deleted.');
	}
}

// The API adds one track per request. It answers 409 when the playlist already has the track, but
// also while the playlist is being removed, when nothing was added.
export async function addPlaylistTracks(
	api: ApiClient,
	playlistId: string,
	trackIds: readonly string[],
	signal?: AbortSignal
) {
	let addedCount = 0;
	let hasConflict = false;

	for (const trackId of trackIds) {
		const result = await api.POST('/playlists/{playlistId}/tracks', {
			params: { path: { playlistId } },
			body: { trackId },
			cache: 'no-store',
			signal
		});
		const status = result.response.status;

		if (status === 201) {
			addedCount += 1;
		} else if (status === 409) {
			hasConflict = true;
		} else {
			error(toUpstreamStatus(status), 'The song could not be added to the playlist.');
		}
	}

	if (hasConflict) {
		// A playlist that is being removed can no longer be read.
		unwrapApiResponse(
			await api.GET('/playlists/{id}', {
				params: { path: { id: playlistId } },
				cache: 'no-store',
				signal
			})
		);
	}

	return addedCount;
}

export async function removePlaylistTrack(
	api: ApiClient,
	playlistId: string,
	trackId: string,
	signal?: AbortSignal
) {
	if (!isUuid(playlistId) || !isUuid(trackId)) {
		error(400, 'Invalid playlist or track ID.');
	}

	const result = await api.DELETE('/playlists/{playlistId}/tracks/{trackId}', {
		params: { path: { playlistId, trackId } },
		cache: 'no-store',
		signal
	});

	if (result.response.status !== 204) {
		error(toUpstreamStatus(result.response.status), 'The song could not be removed.');
	}
}

export async function reservePlaylistCover(api: ApiClient, value: unknown) {
	const request = readCoverReservationRequest(value, { describeCover: describeCollectionCover });
	const result = unwrapApiResponse(
		await api.POST('/playlists/upload-picture', { body: request, cache: 'no-store' })
	);

	return parseCoverReservation(result, request.contentType);
}
