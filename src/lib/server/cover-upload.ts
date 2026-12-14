import { error } from '@sveltejs/kit';

import { isRecord } from '#lib/data/guards';
import { isUuid } from '#lib/data/ids';
import { isSafeUploadUrl } from '#lib/data/upload';

type CoverReservationRequest = {
	fileType: string;
	contentType: string;
	expectedSizeBytes: number;
};

type CoverReservation = {
	intentId: string;
	contentType: string;
	expiresInSeconds: number;
	uploadUrl: string;
};

type CoverDescription = { extension: string; contentType: string };

/** Validates the browser's cover description against the formats a route allows. */
export function readCoverReservationRequest(
	value: unknown,
	options: { describeCover: (file: { name: string; size: number }) => CoverDescription }
): CoverReservationRequest {
	if (!isRecord(value)) {
		error(400, 'Invalid cover upload request.');
	}

	const { fileType, contentType, expectedSizeBytes } = value;
	if (
		typeof fileType !== 'string' ||
		typeof contentType !== 'string' ||
		typeof expectedSizeBytes !== 'number' ||
		!Number.isSafeInteger(expectedSizeBytes) ||
		expectedSizeBytes <= 0
	) {
		error(400, 'Invalid cover upload description.');
	}

	try {
		const description = options.describeCover({
			name: `cover.${fileType}`,
			size: expectedSizeBytes
		});
		if (description.extension !== fileType || description.contentType !== contentType) {
			throw new Error('The cover type does not match its file type.');
		}
	} catch {
		error(400, 'Invalid cover upload description.');
	}

	return { fileType, contentType, expectedSizeBytes };
}

/** Validates the reservation the API returned for a cover upload. */
export function parseCoverReservation(
	value: unknown,
	expectedContentType: string
): CoverReservation {
	if (!isRecord(value)) {
		error(502, 'Musify returned an invalid cover reservation.');
	}

	const { intentId, contentType, uploadUrl } = value;
	const expiresInSeconds = Number(value.expiresInSeconds);
	if (
		!isUuid(intentId) ||
		contentType !== expectedContentType ||
		!Number.isFinite(expiresInSeconds) ||
		expiresInSeconds <= 0 ||
		!isSafeUploadUrl(uploadUrl)
	) {
		error(502, 'Musify returned an invalid cover reservation.');
	}

	return { intentId, contentType, expiresInSeconds, uploadUrl };
}
