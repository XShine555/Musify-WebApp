import { error } from '@sveltejs/kit';

import {
	describeCollectionCover,
	parsePlaylist,
	validatePlaylistMetadata
} from '#lib/data/playlists';
import type { Playlist, PlaylistSummary } from '#lib/data/playlists';
import { isNonnegativeInteger, parseCount } from '#lib/data/guards';
import { isUuid } from '#lib/data/ids';
import { unwrapApiResponse, type ApiClient } from '#lib/server/api-client';
import { parseCoverReservation, readCoverReservationRequest } from '#lib/server/cover-upload';
import { toUpstreamStatus } from '#lib/server/endpoint';
import {
	COLLECT_PAGE_SIZE_ITEMS,
	collectLibraryItems,
	loadPlaylistTracks
} from '#lib/server/library';

const COUNT_CONCURRENCY = 5;

function readPlaylist(value: unknown) {
	try {
		return parsePlaylist(value);
	} catch {
		error(502, 'Musify returned an invalid playlist.');
	}
}

export async function loadOwnedPlaylists(
	api: ApiClient,
	options: { userId: string; onlyPublic?: boolean }
) {
	const { userId, onlyPublic = false } = options;
	const items = await collectLibraryItems(async (pageNumber) =>
		unwrapApiResponse(
			await api.GET('/playlists/users/{userId}', {
				params: {
					path: { userId },
					query: {
						pageNumber,
						pageSize: COLLECT_PAGE_SIZE_ITEMS,
						...(onlyPublic ? { onlyPublic: true } : {})
					}
				},
				cache: 'no-store'
			})
		)
	);
	const playlists = items
		.map(readPlaylist)
		.filter((playlist) => !onlyPublic || playlist.visibility === 'Public');

	if (new Set(playlists.map((playlist) => playlist.id)).size !== playlists.length) {
		error(502, 'Musify returned duplicate library playlists.');
	}

	return playlists;
}

export async function loadPlaylistLibrary(
	api: ApiClient,
	options: { userId: string; onlyPublic?: boolean }
): Promise<PlaylistSummary[]> {
	const playlists = await loadOwnedPlaylists(api, options);
	const summaries: PlaylistSummary[] = [];

	for (let index = 0; index < playlists.length; index += COUNT_CONCURRENCY) {
		const batch = await Promise.all(
			playlists.slice(index, index + COUNT_CONCURRENCY).map(async (playlist) => {
				const page = unwrapApiResponse(
					await api.GET('/playlists/{playlistId}/tracks', {
						params: { path: { playlistId: playlist.id }, query: { pageNumber: 1, pageSize: 1 } },
						cache: 'no-store'
					})
				);

				if (!isNonnegativeInteger(page?.totalItemCount)) {
					error(502, 'Musify returned an invalid playlist song count.');
				}

				return { ...playlist, trackCount: parseCount(page.totalItemCount) };
			})
		);
		summaries.push(...batch);
	}

	return summaries;
}

export async function loadPlaylistDetails(
	api: ApiClient,
	userId: string | null,
	playlistId: string
) {
	if (!isUuid(playlistId)) {
		error(404, 'Playlist not found.');
	}

	const [response, ownedPlaylists, tracks] = await Promise.all([
		api.GET('/playlists/{id}', { params: { path: { id: playlistId } }, cache: 'no-store' }),
		userId ? loadOwnedPlaylists(api, { userId }) : Promise.resolve([]),
		loadPlaylistTracks(api, playlistId)
	]);
	const playlist = readPlaylist(unwrapApiResponse(response));

	if (playlist.id !== playlistId) {
		error(502, 'Musify returned a different playlist.');
	}

	return { playlist, tracks, isOwned: ownedPlaylists.some((owned) => owned.id === playlistId) };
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

export async function changePlaylist(
	api: ApiClient,
	userId: string,
	playlistId: string,
	value: unknown
) {
	if (!isUuid(playlistId)) {
		error(400, 'Invalid playlist ID.');
	}

	const details = readDetails(value);
	await requireOwnedPlaylist(api, userId, playlistId);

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

export async function changePlaylistImage(
	api: ApiClient,
	userId: string,
	playlistId: string,
	value: unknown
) {
	if (!isUuid(playlistId)) {
		error(400, 'Invalid playlist ID.');
	}

	const imageIntentId = readImageIntentId(value);
	await requireOwnedPlaylist(api, userId, playlistId);

	const response = unwrapApiResponse(
		await api.PATCH('/playlists/{playlistId}/image', {
			params: { path: { playlistId } },
			cache: 'no-store',
			body: { imageIntentId }
		})
	);

	return readChangedPlaylist(response, playlistId);
}

function readChangedPlaylist(response: unknown, playlistId: string) {
	const changed = readPlaylist(response);

	if (changed.id !== playlistId) {
		error(502, 'Musify returned a different updated playlist.');
	}

	return changed;
}

export async function deletePlaylist(
	api: ApiClient,
	userId: string,
	playlistId: string,
	signal?: AbortSignal
) {
	if (!isUuid(playlistId)) {
		error(400, 'Invalid playlist ID.');
	}

	await requireOwnedPlaylist(api, userId, playlistId);
	const result = await api.DELETE('/playlists/{playlistId}', {
		params: { path: { playlistId } },
		cache: 'no-store',
		signal
	});

	if (result.response.status !== 204) {
		error(toUpstreamStatus(result.response.status), 'The playlist could not be deleted.');
	}
}

// The API adds one track per request; 409 means the track is already in the playlist.
export async function addPlaylistTracks(
	api: ApiClient,
	playlistId: string,
	trackIds: readonly string[],
	signal?: AbortSignal
) {
	let addedCount = 0;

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
		} else if (status !== 409) {
			error(toUpstreamStatus(status), 'The song could not be added to the playlist.');
		}
	}

	return addedCount;
}

async function requireOwnedPlaylist(api: ApiClient, userId: string, playlistId: string) {
	if (!isUuid(playlistId)) {
		error(400, 'Invalid playlist ID.');
	}

	const ownedPlaylists = await loadOwnedPlaylists(api, { userId });
	const playlist = ownedPlaylists.find((item) => item.id === playlistId);

	if (!playlist) {
		error(403, 'Only your own playlists can be changed.');
	}

	return playlist;
}

export async function removePlaylistTrack(
	api: ApiClient,
	userId: string,
	playlistId: string,
	trackId: string,
	signal?: AbortSignal
) {
	if (!isUuid(trackId)) {
		error(400, 'Invalid track ID.');
	}

	await requireOwnedPlaylist(api, userId, playlistId);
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
