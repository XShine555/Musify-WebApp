import { coverUrlsAtAllSizes } from '#lib/data/artwork';
import { isUuid } from '#lib/data/ids';
import { describeUploadFile, validateUploadMetadata } from '#lib/data/upload';
import type { Genre, GenreOption } from '#lib/data/upload';
import type { ManagedTrack } from '#lib/types/music';
import { uploadToStorage } from '#lib/upload/storage';

class TrackSaveError extends Error {
	constructor(message: string) {
		super(message);
	}
}

async function requestJson(
	request: typeof fetch,
	path: string,
	body: unknown,
	method: 'POST' | 'PUT' | 'PATCH',
	signal: AbortSignal
) {
	const response = await request(path, {
		method,
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(body),
		signal,
		cache: 'no-store'
	});
	if (!response.ok) {
		throw new TrackSaveError(`The song could not be saved (${response.status}).`);
	}

	return response.json() as Promise<unknown>;
}

function readReservation(value: unknown, contentType: string) {
	if (!value || typeof value !== 'object') {
		throw new TrackSaveError('The cover upload reservation is invalid.');
	}

	const reservation = value as {
		intentId?: unknown;
		uploadUrl?: unknown;
		contentType?: unknown;
		expiresInSeconds?: unknown;
	};
	if (
		!isUuid(reservation.intentId) ||
		typeof reservation.uploadUrl !== 'string' ||
		reservation.contentType !== contentType ||
		!Number.isFinite(Number(reservation.expiresInSeconds)) ||
		Number(reservation.expiresInSeconds) <= 0
	) {
		throw new TrackSaveError('The cover upload reservation is invalid.');
	}

	try {
		const uploadUrl = new URL(reservation.uploadUrl);
		if (
			!['http:', 'https:'].includes(uploadUrl.protocol) ||
			uploadUrl.username ||
			uploadUrl.password ||
			uploadUrl.hash
		) {
			throw new Error('Invalid storage URL.');
		}
	} catch {
		throw new TrackSaveError('The cover upload URL is invalid.');
	}

	return {
		intentId: reservation.intentId,
		uploadUrl: reservation.uploadUrl,
		expiresInSeconds: Number(reservation.expiresInSeconds)
	};
}

export async function saveTrackDraft(options: {
	request: typeof fetch;
	track: ManagedTrack;
	title: string;
	genres: Genre[];
	availableGenres: readonly GenreOption[];
	cover: File | null;
	signal: AbortSignal;
	isIllustrative: boolean;
}): Promise<void> {
	const { request, track, title, genres, availableGenres, cover, signal, isIllustrative } = options;
	if (isIllustrative) {
		throw new TrackSaveError('Illustrative songs cannot be saved.');
	}

	validateUploadMetadata(title, genres, availableGenres);

	let pictureIntentId: string | null = null;
	if (cover) {
		const description = describeUploadFile(cover, 'picture');
		const startedAt = Date.now();
		const reservationValue = await requestJson(
			request,
			'/api/tracks/upload-picture',
			{
				fileType: description.extension,
				contentType: description.contentType,
				expectedSizeBytes: description.sizeBytes
			},
			'POST',
			signal
		);
		const reservation = readReservation(reservationValue, description.contentType);

		await uploadToStorage(request, reservation.uploadUrl, cover, description.contentType, signal);
		if (Date.now() >= startedAt + reservation.expiresInSeconds * 1000) {
			throw new TrackSaveError('The cover upload reservation expired.');
		}

		pictureIntentId = reservation.intentId;
	}

	const trackPath = `/api/tracks/${encodeURIComponent(track.id)}`;
	let savedTrack = await requestJson(
		request,
		trackPath,
		{ title: title.trim(), tags: genres },
		'PUT',
		signal
	);

	// The cover is a separate image change applied after the full metadata update.
	if (pictureIntentId) {
		savedTrack = await requestJson(
			request,
			trackPath,
			{ imageIntentId: pictureIntentId },
			'PATCH',
			signal
		);
	}

	if (
		!savedTrack ||
		typeof savedTrack !== 'object' ||
		!('id' in savedTrack) ||
		savedTrack.id !== track.id
	) {
		throw new TrackSaveError('The saved song could not be verified. Refresh your library.');
	}

	if (pictureIntentId) {
		// The saved song is already confirmed; a failed reload only shows the previous cover until
		// the cached copy expires.
		await Promise.allSettled(
			coverUrlsAtAllSizes('tracks', track.id).map((url) =>
				request(url, { cache: 'reload', signal })
			)
		);
	}
}
