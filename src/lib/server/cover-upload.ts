import { error } from '@sveltejs/kit';

import { isRecord, toNumber } from '#lib/data/guards';
import { isCoverReservation, type CoverReservation } from '#lib/data/upload';

type CoverReservationRequest = {
	fileType: string;
	contentType: string;
	expectedSizeBytes: number;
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
	const reservation = isRecord(value)
		? {
				intentId: value.intentId,
				contentType: value.contentType,
				expiresInSeconds: toNumber(value.expiresInSeconds),
				uploadUrl: value.uploadUrl
			}
		: null;

	if (!isCoverReservation(reservation) || reservation.contentType !== expectedContentType) {
		error(502, 'Musify returned an invalid cover reservation.');
	}

	return reservation;
}
