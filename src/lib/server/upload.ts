import { error } from '@sveltejs/kit';

import type { components } from '#lib/api/schema';
import {
	describeUploadFile,
	isUploadIntentId,
	parseGenreOptions,
	parseUploadReservation,
	validateUploadMetadata
} from '#lib/data/upload';
import type { createTypedApiClient } from '#lib/server/api-client';
import { unwrapApiResponse } from '#lib/server/api-client';

type ApiClient = ReturnType<typeof createTypedApiClient>;
type ReservationRequest = components['schemas']['RequestTrackUploadUrlsRequest'];
type CreationRequest = components['schemas']['CreateTrackRequest'];

export async function loadUploadGenres(api: ApiClient) {
	const response = unwrapApiResponse(await api.GET('/genres/available', { cache: 'no-store' }));

	try {
		return parseGenreOptions(response);
	} catch {
		error(502, 'Musify returned invalid available genres.');
	}
}

export function readReservationRequest(value: unknown): ReservationRequest {
	if (!value || typeof value !== 'object') {
		error(400, 'Invalid upload request.');
	}

	const request = value as Partial<ReservationRequest>;

	if (
		typeof request.audioFileType !== 'string' ||
		typeof request.audioContentType !== 'string' ||
		typeof request.pictureFileType !== 'string' ||
		typeof request.pictureContentType !== 'string' ||
		!Number.isSafeInteger(request.expectedAudioSizeBytes) ||
		Number(request.expectedAudioSizeBytes) <= 0 ||
		!Number.isSafeInteger(request.expectedPictureSizeBytes) ||
		Number(request.expectedPictureSizeBytes) <= 0
	) {
		error(400, 'Invalid upload file descriptions.');
	}

	try {
		const audio = describeUploadFile(
			{ name: `upload.${request.audioFileType}`, size: Number(request.expectedAudioSizeBytes) },
			'audio'
		);
		const picture = describeUploadFile(
			{ name: `upload.${request.pictureFileType}`, size: Number(request.expectedPictureSizeBytes) },
			'picture'
		);

		if (
			audio.extension !== request.audioFileType ||
			picture.extension !== request.pictureFileType ||
			audio.contentType !== request.audioContentType ||
			picture.contentType !== request.pictureContentType
		) {
			throw new Error('Unsupported upload format.');
		}
	} catch {
		error(400, 'Invalid upload file descriptions.');
	}

	return {
		audioFileType: request.audioFileType,
		audioContentType: String(request.audioContentType),
		pictureFileType: request.pictureFileType,
		pictureContentType: String(request.pictureContentType),
		expectedAudioSizeBytes: request.expectedAudioSizeBytes,
		expectedPictureSizeBytes: request.expectedPictureSizeBytes
	};
}

export async function reserveTrackUpload(api: ApiClient, value: unknown) {
	const body = readReservationRequest(value);
	const response = unwrapApiResponse(
		await api.POST('/tracks/upload-urls', { body, cache: 'no-store' })
	);

	try {
		return parseUploadReservation(response);
	} catch {
		error(502, 'Musify returned an invalid upload reservation.');
	}
}

export async function createUploadedTrack(api: ApiClient, value: unknown) {
	if (!value || typeof value !== 'object') {
		error(400, 'Invalid track creation request.');
	}

	const request = value as Partial<CreationRequest>;

	if (
		typeof request.title !== 'string' ||
		!Array.isArray(request.tags) ||
		!request.tags.every((tag) => typeof tag === 'string') ||
		typeof request.isExplicit !== 'boolean' ||
		!isUploadIntentId(request.audioIntentId) ||
		!isUploadIntentId(request.pictureIntentId)
	) {
		error(400, 'Invalid track creation request.');
	}

	const genres = await loadUploadGenres(api);
	try {
		validateUploadMetadata(request.title, request.tags, genres);
	} catch (failure) {
		error(400, failure instanceof Error ? failure.message : 'Invalid track metadata.');
	}

	const body: CreationRequest = {
		title: request.title.trim(),
		tags: request.tags,
		isExplicit: request.isExplicit,
		audioIntentId: request.audioIntentId,
		pictureIntentId: request.pictureIntentId
	};
	const track = unwrapApiResponse(await api.POST('/tracks', { body, cache: 'no-store' }));

	if (!isUploadIntentId(track?.id) || typeof track.title !== 'string') {
		error(502, 'Musify returned an invalid created track.');
	}

	return { id: track.id, title: track.title, audioStatus: track.audioStatus };
}
