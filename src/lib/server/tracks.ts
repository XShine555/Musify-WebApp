import { error } from '@sveltejs/kit';
import createClient from 'openapi-fetch';

import type { components, paths } from '#lib/api/schema';
import {
	describeUploadFile,
	isGenre,
	isUploadIntentId,
	parseGenreOptions,
	validateUploadMetadata
} from '#lib/data/upload';
import type { Genre } from '#lib/data/upload';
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

type TrackUpdateRequest = {
	newTitle: string;
	newTags: Genre[];
	newPictureIntentId: string | null;
};

type TrackApiPaths = Omit<paths, '/tracks/{trackId}'> & {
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
	'/tracks/{trackId}': {
		parameters: { query?: never; header?: never; path?: never; cookie?: never };
		put: {
			parameters: {
				query?: never;
				header?: never;
				path: { trackId: string };
				cookie?: never;
			};
			requestBody: { content: { 'application/json': TrackUpdateRequest } };
			responses: {
				200: {
					headers: Record<string, unknown>;
					content: { 'application/json': components['schemas']['TrackApplicationResponse'] };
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

export async function updateTrack(api: ApiClient, trackId: string, value: unknown) {
	if (!isUploadIntentId(trackId)) {
		error(400, 'Invalid song ID.');
	}
	if (!value || typeof value !== 'object') {
		error(400, 'Invalid song details.');
	}

	const request = value as Partial<TrackUpdateRequest>;
	if (
		typeof request.newTitle !== 'string' ||
		!Array.isArray(request.newTags) ||
		!request.newTags.every(isGenre) ||
		(request.newPictureIntentId !== null && !isUploadIntentId(request.newPictureIntentId))
	) {
		error(400, 'Invalid song details.');
	}

	const genresResponse = unwrapApiResponse(
		await api.GET('/genres/available', { cache: 'no-store' })
	);
	let availableGenres;
	try {
		availableGenres = parseGenreOptions(genresResponse);
		validateUploadMetadata(request.newTitle, request.newTags, availableGenres);
	} catch (failure) {
		error(400, failure instanceof Error ? failure.message : 'Invalid song details.');
	}

	return unwrapApiResponse(
		await api.PUT('/tracks/{trackId}', {
			params: { path: { trackId } },
			body: {
				newTitle: request.newTitle.trim(),
				newTags: request.newTags,
				newPictureIntentId: request.newPictureIntentId
			},
			cache: 'no-store'
		})
	);
}
