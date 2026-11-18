import { describePlaylistCover } from '#lib/data/playlists';
import { isUploadIntentId } from '#lib/data/upload';
import { uploadToStorage } from '#lib/upload/storage.ts';

export class AlbumSaveError extends Error {
	constructor(
		message: string,
		readonly isUncertain: boolean
	) {
		super(message);
	}
}

export async function saveAlbum(
	request: typeof fetch,
	draft: { title: string; description: string; cover: File; trackIds: string[] },
	signal: AbortSignal
) {
	const description = describePlaylistCover(draft.cover);
	const reservationResponse = await request('/api/albums/upload-picture', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({
			fileType: description.extension,
			contentType: description.contentType,
			expectedSizeBytes: description.sizeBytes
		}),
		signal
	});
	if (!reservationResponse.ok) {
		throw new AlbumSaveError('The cover could not be reserved.', false);
	}

	const reservation = await reservationResponse.json();
	const url = new URL(reservation.uploadUrl);
	if (
		!isUploadIntentId(reservation.intentId) ||
		reservation.contentType !== description.contentType ||
		!Number.isFinite(reservation.expiresInSeconds) ||
		reservation.expiresInSeconds <= 0 ||
		!['http:', 'https:'].includes(url.protocol) ||
		url.username ||
		url.password ||
		url.hash
	) {
		throw new AlbumSaveError('Invalid cover reservation.', false);
	}

	const expiresAt = Date.now() + reservation.expiresInSeconds * 1000;
	await uploadToStorage(
		request,
		reservation.uploadUrl,
		draft.cover,
		reservation.contentType,
		signal
	);
	if (Date.now() >= expiresAt) {
		throw new AlbumSaveError('The cover reservation expired. Choose the cover again.', false);
	}

	let response: Response;
	try {
		response = await request('/api/albums', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				title: draft.title,
				description: draft.description || null,
				pictureIntentId: reservation.intentId,
				trackIds: draft.trackIds
			}),
			signal
		});
	} catch {
		throw new AlbumSaveError(
			'Album creation was not confirmed. Check Albums before creating another album.',
			true
		);
	}

	if (!response.ok) {
		throw new AlbumSaveError(
			'The album request failed (' + response.status + ').',
			response.status >= 500
		);
	}

	try {
		const result = await response.json();
		if (
			!isUploadIntentId(result.albumId) ||
			!Array.isArray(result.failedTrackIds) ||
			!result.failedTrackIds.every(isUploadIntentId)
		) {
			throw new Error('Invalid creation response.');
		}

		return result as { albumId: string; failedTrackIds: string[] };
	} catch {
		throw new AlbumSaveError(
			'Album creation was not confirmed. Check Albums before creating another album.',
			true
		);
	}
}
