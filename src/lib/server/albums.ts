import { error } from '@sveltejs/kit';

import { toAlbumCard } from '#lib/data/albums';
import { toCatalogTrack } from '#lib/data/tracks';
import { describePlaylistCover } from '#lib/data/playlists';
import { isUploadIntentId } from '#lib/data/upload';
import { collectLibraryItems } from '#lib/server/library';
import { loadUserMusic } from '#lib/server/music';
import { unwrapApiResponse, type createTypedApiClient } from '#lib/server/api-client';

type ApiClient = ReturnType<typeof createTypedApiClient>;

export async function loadUserAlbums(api: ApiClient, userId: string, ownerName: string) {
	const albums = await collectLibraryItems(async (pageNumber) =>
		unwrapApiResponse(
			await api.GET('/albums/users/{userId}', {
				params: { path: { userId }, query: { pageNumber, pageSize: 100 } },
				cache: 'no-store'
			})
		)
	);
	try {
		if (albums.some((album) => album.ownerUserId !== userId)) {
			throw new Error('Unexpected album owner.');
		}

		return albums.map((album) => toAlbumCard(album, ownerName));
	} catch {
		error(502, 'Musify returned invalid owned albums.');
	}
}

export async function reserveAlbumCover(api: ApiClient, value: unknown) {
	if (!value || typeof value !== 'object') {
		error(400, 'Invalid album cover request.');
	}

	const body = value as { fileType: string; contentType: string; expectedSizeBytes: number };
	try {
		const description = describePlaylistCover({
			name: 'cover.' + body.fileType,
			size: body.expectedSizeBytes
		});
		if (description.contentType !== body.contentType) {
			throw new Error('Invalid content type.');
		}
	} catch {
		error(400, 'Choose a JPEG or PNG cover of up to 10 MB.');
	}

	const result = unwrapApiResponse(
		await api.POST('/albums/upload-picture', {
			body: {
				fileType: body.fileType,
				contentType: body.contentType,
				expectedSizeBytes: body.expectedSizeBytes
			},
			cache: 'no-store'
		})
	);
	try {
		const url = new URL(result.uploadUrl);
		if (
			!isUploadIntentId(result.intentId) ||
			result.contentType !== body.contentType ||
			!Number.isFinite(Number(result.expiresInSeconds)) ||
			Number(result.expiresInSeconds) <= 0 ||
			!['http:', 'https:'].includes(url.protocol) ||
			url.username ||
			url.password ||
			url.hash
		) {
			throw new Error('Invalid reservation.');
		}
	} catch {
		error(502, 'Musify returned an invalid album cover reservation.');
	}

	return {
		intentId: result.intentId,
		uploadUrl: result.uploadUrl,
		contentType: result.contentType,
		expiresInSeconds: Number(result.expiresInSeconds)
	};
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
		request.title.trim().length > 200 ||
		(request.description !== null &&
			(typeof request.description !== 'string' || request.description.length > 256)) ||
		!isUploadIntentId(request.pictureIntentId) ||
		!Array.isArray(request.trackIds) ||
		!request.trackIds.every(isUploadIntentId) ||
		new Set(request.trackIds).size !== request.trackIds.length
	) {
		error(400, 'Invalid album details or songs.');
	}

	const ownedTracks = await loadUserMusic(api, userId);
	if (
		request.trackIds.some(
			(id) => !ownedTracks.some((track) => track.id === id && track.audioStatus === 'Completed')
		)
	) {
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
	if (!isUploadIntentId(response?.id) || response.ownerUserId !== userId) {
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
	if (!isUploadIntentId(albumId)) {
		error(404, 'Album not found.');
	}

	const [response, tracks] = await Promise.all([
		api.GET('/albums/{id}', { params: { path: { id: albumId } }, cache: 'no-store' }),
		collectLibraryItems(async (pageNumber) =>
			unwrapApiResponse(
				await api.GET('/albums/{albumId}/tracks', {
					params: { path: { albumId }, query: { pageNumber, pageSize: 100 } },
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
			album: toAlbumCard(album, typeof owner?.name === 'string' ? owner.name : ''),
			description: typeof album.description === 'string' ? album.description : null,
			tracks: tracks.map(toCatalogTrack)
		};
	} catch {
		error(502, 'Musify returned an invalid album.');
	}
}
