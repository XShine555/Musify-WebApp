import { isRecord } from '#lib/data/guards';
import { isUuid } from '#lib/data/ids';
import { describeCollectionCover, validatePlaylistMetadata } from '#lib/data/playlists';
import type { Playlist, PlaylistDraft } from '#lib/data/playlists';
import { reloadCover, uploadCover } from '#lib/upload/cover';
import { MutationError, requestJson } from '#lib/utils/mutation';

const UNCERTAIN_MESSAGE = 'The save result is uncertain. Refresh Library before trying again.';

type SaveRequest = { request: typeof fetch; signal: AbortSignal };

/** Reads the id of a saved playlist; anything else leaves the result unconfirmed. */
function readSavedId(saved: unknown, expectedId?: string): string {
	if (
		!isRecord(saved) ||
		!isUuid(saved.id) ||
		(expectedId !== undefined && saved.id !== expectedId)
	) {
		throw new MutationError(
			'The saved playlist could not be verified. Refresh Library before trying again.',
			true
		);
	}

	return saved.id;
}

async function changePlaylistCover(
	options: SaveRequest & { playlistId: string; playlistPath: string; imageIntentId: string }
): Promise<void> {
	const { request, signal, playlistId, playlistPath, imageIntentId } = options;
	const saved = await requestJson({
		request,
		path: playlistPath,
		method: 'PATCH',
		body: { imageIntentId },
		signal,
		failureMessage: 'The playlist details were saved, but the cover could not be changed',
		uncertainMessage:
			'The playlist details were saved, but the cover change is uncertain. Refresh Library before trying again.'
	});

	readSavedId(saved, playlistId);
	await reloadCover({ request, kind: 'playlists', id: playlistId, signal });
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
		throw new MutationError('Illustrative playlists cannot be saved.', false);
	}

	validatePlaylistMetadata(draft.name, draft.description);

	const pictureIntentId = draft.cover
		? await uploadCover({
				request,
				kind: 'playlists',
				cover: draft.cover,
				description: describeCollectionCover(draft.cover),
				signal
			})
		: null;
	const playlistPath = original
		? `/api/playlists/${encodeURIComponent(original.id)}`
		: '/api/playlists';
	const details = {
		name: draft.name.trim(),
		description: draft.description?.trim() || null,
		visibility: draft.visibility
	};
	const saved = await requestJson({
		request,
		path: playlistPath,
		method: original ? 'PUT' : 'POST',
		body: original ? details : { ...details, pictureIntentId },
		signal,
		failureMessage: 'The playlist could not be saved',
		uncertainMessage: UNCERTAIN_MESSAGE
	});
	const playlistId = readSavedId(saved, original?.id);

	// An edit sends the full details first; the new cover is a separate picture change.
	if (original && pictureIntentId) {
		await changePlaylistCover({
			request,
			signal,
			playlistId,
			playlistPath,
			imageIntentId: pictureIntentId
		});
	}

	return playlistId;
}
