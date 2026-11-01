import { isUploadIntentId } from '#lib/data/upload';

export class PlaylistDeletionError extends Error {
	constructor(
		message: string,
		readonly isUncertain: boolean
	) {
		super(message);
	}
}

export async function deletePlaylist(options: {
	request: typeof fetch;
	playlistId: string;
	signal: AbortSignal;
	isIllustrative: boolean;
}) {
	const { request, playlistId, signal, isIllustrative } = options;

	if (isIllustrative || !isUploadIntentId(playlistId)) {
		throw new PlaylistDeletionError('This playlist cannot be deleted.', false);
	}

	let response: Response | undefined;

	try {
		response = await request(`/api/playlists/${encodeURIComponent(playlistId)}`, {
			method: 'DELETE',
			cache: 'no-store',
			signal
		});
	} catch (failure) {
		if (signal.aborted) {
			throw failure;
		}
	}

	if (response?.status === 204) {
		return;
	}

	if (response && response.status !== 404 && response.status < 500) {
		throw new PlaylistDeletionError(
			`The playlist could not be deleted (${response.status}).`,
			false
		);
	}

	// A lost confirmation may follow a committed deletion. Reconcile through a read, never a retry.
	try {
		const collection = await request('/api/playlists', { cache: 'no-store', signal });
		const playlistIds: unknown = collection.ok ? await collection.json() : null;

		if (!Array.isArray(playlistIds) || !playlistIds.every(isUploadIntentId)) {
			throw new Error('Invalid playlist collection response.');
		}

		if (!playlistIds.includes(playlistId)) {
			return;
		}
	} catch {
		throw new PlaylistDeletionError(
			'The deletion result is uncertain. Refresh the page before trying again.',
			true
		);
	}

	throw new PlaylistDeletionError(
		'The playlist is still in your library. It has not been deleted.',
		false
	);
}
