import { describePlaylistCover, validatePlaylistMetadata } from '#lib/data/playlists';
import type { Playlist, PlaylistDraft } from '#lib/data/playlists';
import { isUploadIntentId } from '#lib/data/upload';
import { coverUrlsAtAllSizes } from '#lib/data/artwork';
import { uploadToStorage } from '#lib/upload/storage';

export class PlaylistSaveError extends Error {
	constructor(
		message: string,
		readonly isUncertain: boolean
	) {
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
		throw new PlaylistSaveError(
			`The playlist operation failed (${response.status}).`,
			response.status >= 500
		);
	}

	return response.json() as Promise<unknown>;
}

async function changeCover(
	request: typeof fetch,
	playlistPath: string,
	imageIntentId: string,
	signal: AbortSignal
) {
	try {
		return await requestJson(request, playlistPath, { imageIntentId }, 'PATCH', signal);
	} catch (failure) {
		if (failure instanceof PlaylistSaveError) {
			throw new PlaylistSaveError(
				`The playlist details were saved, but the cover could not be changed. ${failure.message}`,
				failure.isUncertain
			);
		}

		throw failure;
	}
}

export async function savePlaylistDraft(options: {
	request: typeof fetch;
	draft: PlaylistDraft;
	original?: Playlist;
	signal: AbortSignal;
	isIllustrative: boolean;
}): Promise<string> {
	const { request, draft, original, signal, isIllustrative } = options;
	if (isIllustrative) {
		throw new PlaylistSaveError('Illustrative playlists cannot be saved.', false);
	}

	validatePlaylistMetadata(draft.name, draft.description);
	let pictureIntentId: string | null = null;

	if (draft.cover) {
		const cover = describePlaylistCover(draft.cover);
		const startedAt = Date.now();
		const value = await requestJson(
			request,
			'/api/playlists/upload-picture',
			{
				fileType: cover.extension,
				contentType: cover.contentType,
				expectedSizeBytes: cover.sizeBytes
			},
			'POST',
			signal
		);
		if (!value || typeof value !== 'object') {
			throw new PlaylistSaveError('Invalid playlist cover reservation.', false);
		}

		const reservation = value as {
			intentId?: unknown;
			uploadUrl?: unknown;
			contentType?: unknown;
			expiresInSeconds?: unknown;
		};
		if (
			!isUploadIntentId(reservation.intentId) ||
			typeof reservation.uploadUrl !== 'string' ||
			reservation.contentType !== cover.contentType ||
			!Number.isFinite(Number(reservation.expiresInSeconds)) ||
			Number(reservation.expiresInSeconds) <= 0
		) {
			throw new PlaylistSaveError('Invalid playlist cover reservation.', false);
		}

		const uploadUrl = new URL(reservation.uploadUrl);
		if (
			!['http:', 'https:'].includes(uploadUrl.protocol) ||
			uploadUrl.username ||
			uploadUrl.password ||
			uploadUrl.hash
		) {
			throw new PlaylistSaveError('Invalid playlist storage URL.', false);
		}

		await uploadToStorage(request, reservation.uploadUrl, draft.cover, cover.contentType, signal);
		if (Date.now() >= startedAt + Number(reservation.expiresInSeconds) * 1000) {
			throw new PlaylistSaveError('The cover upload reservation expired.', false);
		}

		pictureIntentId = reservation.intentId;
	}

	try {
		const playlistPath = original
			? `/api/playlists/${encodeURIComponent(original.id)}`
			: '/api/playlists';
		const details = {
			name: draft.name.trim(),
			description: draft.description?.trim() || null,
			visibility: draft.visibility
		};
		let value = await requestJson(
			request,
			playlistPath,
			original ? details : { ...details, pictureIntentId },
			original ? 'PUT' : 'POST',
			signal
		);

		// An edit sends the full details first; the new cover is a separate picture change.
		if (original && pictureIntentId) {
			value = await changeCover(request, playlistPath, pictureIntentId, signal);
		}

		if (
			!value ||
			typeof value !== 'object' ||
			!('id' in value) ||
			!isUploadIntentId(value.id) ||
			(original && value.id !== original.id)
		) {
			throw new PlaylistSaveError(
				'The saved playlist could not be verified. Refresh Library before trying again.',
				true
			);
		}

		if (original && pictureIntentId) {
			// The saved playlist is already confirmed; a failed reload only shows the previous cover
			// until the cached copy expires.
			await Promise.allSettled(
				coverUrlsAtAllSizes('playlists', original.id).map((url) =>
					request(url, { cache: 'reload', signal })
				)
			);
		}

		return value.id;
	} catch (failure) {
		if (failure instanceof PlaylistSaveError) {
			throw failure;
		}

		throw new PlaylistSaveError(
			'The save result is uncertain. Refresh Library before trying again.',
			true
		);
	}
}
