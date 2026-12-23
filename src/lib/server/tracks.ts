import { error } from '@sveltejs/kit';

import { isApiUserId, isUuid } from '#lib/data/ids';
import { toTrackCoauthorMembers } from '#lib/data/music';
import {
	describeUploadFile,
	isGenreName,
	parseGenreOptions,
	validateUploadMetadata
} from '#lib/data/upload';
import { unwrapApiResponse, type ApiClient } from '#lib/server/api-client';
import { parseCoverReservation, readCoverReservationRequest } from '#lib/server/cover-upload';
import { toUpstreamStatus } from '#lib/server/endpoint';

export async function reserveTrackPicture(api: ApiClient, value: unknown) {
	const request = readCoverReservationRequest(value, {
		describeCover: (file) => describeUploadFile(file, 'picture')
	});
	const response = unwrapApiResponse(
		await api.POST('/tracks/upload-picture', { body: request, cache: 'no-store' })
	);

	return parseCoverReservation(response, request.contentType);
}

export async function changeTrack(api: ApiClient, trackId: string, value: unknown) {
	if (!isUuid(trackId)) {
		error(400, 'Invalid song ID.');
	}

	if (!value || typeof value !== 'object') {
		error(400, 'Invalid song details.');
	}

	const request = value as { title?: unknown; tags?: unknown };
	if (
		typeof request.title !== 'string' ||
		!Array.isArray(request.tags) ||
		!request.tags.every(isGenreName)
	) {
		error(400, 'Invalid song details.');
	}

	const genresResponse = unwrapApiResponse(
		await api.GET('/genres/available', { cache: 'no-store' })
	);
	let availableGenres;
	try {
		availableGenres = parseGenreOptions(genresResponse);
		validateUploadMetadata(request.title, request.tags, availableGenres);
	} catch (failure) {
		error(400, failure instanceof Error ? failure.message : 'Invalid song details.');
	}

	return unwrapApiResponse(
		await api.PUT('/tracks/{trackId}', {
			params: { path: { trackId } },
			body: { title: request.title.trim(), tags: request.tags },
			cache: 'no-store'
		})
	);
}

export async function changeTrackImage(api: ApiClient, trackId: string, value: unknown) {
	if (!isUuid(trackId)) {
		error(400, 'Invalid song ID.');
	}

	const request = value && typeof value === 'object' ? (value as { imageIntentId?: unknown }) : {};
	if (!isUuid(request.imageIntentId)) {
		error(400, 'Invalid song cover.');
	}

	return unwrapApiResponse(
		await api.PATCH('/tracks/{trackId}/image', {
			params: { path: { trackId } },
			body: { imageIntentId: request.imageIntentId },
			cache: 'no-store'
		})
	);
}

const MAX_COAUTHOR_INVITES = 20;

export async function loadTrackCoauthors(api: ApiClient, trackId: string) {
	if (!isUuid(trackId)) {
		error(400, 'Invalid song ID.');
	}

	const response = unwrapApiResponse(
		await api.GET('/tracks/{trackId}/co-authors', {
			params: { path: { trackId } },
			cache: 'no-store'
		})
	);

	try {
		return toTrackCoauthorMembers(response);
	} catch {
		error(502, 'Musify returned invalid song coauthors.');
	}
}

// The API invites one user per request.
export async function inviteTrackCoauthors(api: ApiClient, trackId: string, value: unknown) {
	if (!isUuid(trackId)) {
		error(400, 'Invalid song ID.');
	}

	const request = value && typeof value === 'object' ? (value as { userIds?: unknown }) : {};
	if (
		!Array.isArray(request.userIds) ||
		request.userIds.length === 0 ||
		request.userIds.length > MAX_COAUTHOR_INVITES ||
		!request.userIds.every(isApiUserId) ||
		new Set(request.userIds).size !== request.userIds.length
	) {
		error(400, 'Invalid coauthors.');
	}

	for (const userId of request.userIds) {
		const result = await api.POST('/tracks/{trackId}/co-authors', {
			params: { path: { trackId } },
			body: { userId },
			cache: 'no-store'
		});

		if (result.response.status !== 201) {
			error(toUpstreamStatus(result.response.status), 'The coauthors could not be invited.');
		}
	}

	return loadTrackCoauthors(api, trackId);
}

export async function removeTrackCoauthor(api: ApiClient, trackId: string, userId: string) {
	if (!isUuid(trackId) || !isApiUserId(userId)) {
		error(400, 'Invalid coauthor.');
	}

	const result = await api.DELETE('/tracks/{trackId}/co-authors/{userId}', {
		params: { path: { trackId, userId } },
		cache: 'no-store'
	});

	if (result.response.status !== 204) {
		error(toUpstreamStatus(result.response.status), 'The coauthor could not be removed.');
	}
}
