import { error } from '@sveltejs/kit';
import createClient from 'openapi-fetch';

import type { paths } from '#lib/api/schema';
import {
	describeUploadFile,
	isGenre,
	isUploadIntentId,
	parseGenreOptions,
	validateUploadMetadata
} from '#lib/data/upload';
import { toTrackCoauthorMembers } from '#lib/data/music';
import { unwrapApiResponse } from '#lib/server/api';
import { getApiBaseUrl } from '#lib/server/config';

export function createTrackApiClient(options: {
	fetch: typeof fetch;
	accessToken?: string | null;
}) {
	return createClient<TrackApiPaths>({
		baseUrl: getApiBaseUrl(),
		fetch: options.fetch,
		headers: options.accessToken ? { Authorization: `Bearer ${options.accessToken}` } : undefined
	});
}

type TrackPictureReservation = {
	intentId: string;
	contentType: string;
	expiresInSeconds: number;
	uploadUrl: string;
};

type TrackPictureResponse = TrackPictureReservation & {
	bucket: string;
	key: string;
	pictureName: string;
};

type TrackPictureRequest = {
	fileType: string;
	contentType: string;
	expectedSizeBytes: number;
};

// The checked-in OpenAPI snapshot does not include the track picture reservation route.
type TrackApiPaths = paths & {
	'/tracks/upload-picture': {
		parameters: { query?: never; header?: never; path?: never; cookie?: never };
		post: {
			parameters: { query?: never; header?: never; path?: never; cookie?: never };
			requestBody: { content: { 'application/json': TrackPictureRequest } };
			responses: {
				200: {
					headers: Record<string, unknown>;
					content: { 'application/json': TrackPictureResponse };
				};
				default: { headers: Record<string, unknown>; content?: never };
			};
		};
	};
};

type ApiClient = ReturnType<typeof createClient<TrackApiPaths>>;

function readTrackPictureRequest(value: unknown): TrackPictureRequest {
	if (!value || typeof value !== 'object') {
		error(400, 'Invalid cover upload request.');
	}

	const request = value as Partial<TrackPictureRequest>;
	if (
		typeof request.fileType !== 'string' ||
		typeof request.contentType !== 'string' ||
		!Number.isSafeInteger(request.expectedSizeBytes) ||
		Number(request.expectedSizeBytes) <= 0
	) {
		error(400, 'Invalid cover upload description.');
	}

	try {
		const description = describeUploadFile(
			{ name: `cover.${request.fileType}`, size: Number(request.expectedSizeBytes) },
			'picture'
		);
		if (
			description.extension !== request.fileType ||
			description.contentType !== request.contentType
		) {
			throw new Error('Invalid cover type.');
		}
	} catch {
		error(400, 'Invalid cover upload description.');
	}

	return {
		fileType: request.fileType,
		contentType: request.contentType,
		expectedSizeBytes: Number(request.expectedSizeBytes)
	};
}

function validatePictureReservation(value: unknown, contentType: string) {
	if (!value || typeof value !== 'object') {
		error(502, 'Musify returned an invalid song cover reservation.');
	}

	const response = value as Partial<TrackPictureResponse>;
	if (
		!isUploadIntentId(response.intentId) ||
		response.contentType !== contentType ||
		!Number.isFinite(Number(response.expiresInSeconds)) ||
		Number(response.expiresInSeconds) <= 0 ||
		typeof response.uploadUrl !== 'string'
	) {
		error(502, 'Musify returned an invalid song cover reservation.');
	}

	try {
		const uploadUrl = new URL(response.uploadUrl);
		if (
			!['http:', 'https:'].includes(uploadUrl.protocol) ||
			uploadUrl.username ||
			uploadUrl.password ||
			uploadUrl.hash
		) {
			throw new Error('Invalid storage URL.');
		}
	} catch {
		error(502, 'Musify returned an invalid song cover URL.');
	}

	return {
		intentId: response.intentId,
		contentType: response.contentType,
		expiresInSeconds: Number(response.expiresInSeconds),
		uploadUrl: response.uploadUrl
	};
}

export async function reserveTrackPicture(api: ApiClient, value: unknown) {
	const request = readTrackPictureRequest(value);
	const response = unwrapApiResponse(
		await api.POST('/tracks/upload-picture', { body: request, cache: 'no-store' })
	);

	return validatePictureReservation(response, request.contentType);
}

export async function changeTrack(api: ApiClient, trackId: string, value: unknown) {
	if (!isUploadIntentId(trackId)) {
		error(400, 'Invalid song ID.');
	}

	if (!value || typeof value !== 'object') {
		error(400, 'Invalid song details.');
	}

	const request = value as { title?: unknown; tags?: unknown };
	if (
		typeof request.title !== 'string' ||
		!Array.isArray(request.tags) ||
		!request.tags.every(isGenre)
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
	if (!isUploadIntentId(trackId)) {
		error(400, 'Invalid song ID.');
	}

	const request = value && typeof value === 'object' ? (value as { imageIntentId?: unknown }) : {};
	if (!isUploadIntentId(request.imageIntentId)) {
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

const USER_ID_PATTERN = /^[1-9]\d{0,18}$/;
const MAX_COAUTHOR_INVITES = 20;

function isUserId(value: unknown): value is string {
	return typeof value === 'string' && USER_ID_PATTERN.test(value);
}

export async function loadTrackCoauthors(api: ApiClient, trackId: string) {
	if (!isUploadIntentId(trackId)) {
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
	if (!isUploadIntentId(trackId)) {
		error(400, 'Invalid song ID.');
	}

	const request = value && typeof value === 'object' ? (value as { userIds?: unknown }) : {};
	if (
		!Array.isArray(request.userIds) ||
		request.userIds.length === 0 ||
		request.userIds.length > MAX_COAUTHOR_INVITES ||
		!request.userIds.every(isUserId) ||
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
			const status = result.response.status;
			error(status >= 400 && status <= 599 ? status : 502, 'The coauthors could not be invited.');
		}
	}

	return loadTrackCoauthors(api, trackId);
}

export async function removeTrackCoauthor(api: ApiClient, trackId: string, userId: string) {
	if (!isUploadIntentId(trackId) || !isUserId(userId)) {
		error(400, 'Invalid coauthor.');
	}

	const result = await api.DELETE('/tracks/{trackId}/co-authors/{userId}', {
		params: { path: { trackId, userId } },
		cache: 'no-store'
	});

	if (result.response.status !== 204) {
		const status = result.response.status;
		error(status >= 400 && status <= 599 ? status : 502, 'The coauthor could not be removed.');
	}
}
