import { coverUrlsAtAllSizes, type CoverKind } from '#lib/data/artwork';
import { isCoverReservation, type UploadFileDescription } from '#lib/data/upload';
import { uploadToStorage } from '#lib/upload/storage';
import { MutationError, requestJson } from '#lib/utils/mutation';

type CoverUpload = {
	request: typeof fetch;
	kind: CoverKind;
	cover: File;
	description: UploadFileDescription;
	signal: AbortSignal;
};

/**
 * Uploads a cover to storage and returns the intent id that attaches it to a song, album or
 * playlist. Nothing is attached until that id is sent, so every failure here can be tried again.
 */
export async function uploadCover(options: CoverUpload): Promise<string> {
	try {
		return await reserveAndUpload(options);
	} catch (failure) {
		throw new MutationError(
			failure instanceof Error ? failure.message : 'The cover could not be uploaded.',
			false
		);
	}
}

async function reserveAndUpload({ request, kind, cover, description, signal }: CoverUpload) {
	const startedAt = Date.now();
	const reservation = await requestJson({
		request,
		path: `/api/${kind}/upload-picture`,
		method: 'POST',
		body: {
			fileType: description.extension,
			contentType: description.contentType,
			expectedSizeBytes: description.sizeBytes
		},
		signal,
		failureMessage: 'The cover could not be reserved',
		uncertainMessage: 'The cover could not be reserved.'
	});

	if (!isCoverReservation(reservation) || reservation.contentType !== description.contentType) {
		throw new Error('The cover upload reservation is invalid.');
	}

	await uploadToStorage(request, reservation.uploadUrl, cover, reservation.contentType, signal);

	if (Date.now() >= startedAt + reservation.expiresInSeconds * 1000) {
		throw new Error('The cover upload reservation expired. Choose the cover again.');
	}

	return reservation.intentId;
}

/**
 * Replaces the cached copies of a cover that was just changed. The change is already confirmed, so
 * a failed reload only shows the previous cover until the cached copy expires.
 */
export async function reloadCover(options: {
	request: typeof fetch;
	kind: CoverKind;
	id: string;
	signal: AbortSignal;
}): Promise<void> {
	const { request, kind, id, signal } = options;

	await Promise.allSettled(
		coverUrlsAtAllSizes(kind, id).map((url) => request(url, { cache: 'reload', signal }))
	);
}
