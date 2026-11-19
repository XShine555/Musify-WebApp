import { isUploadIntentId } from '#lib/data/upload';

export class PlaylistRemovalError extends Error {
	constructor(
		message: string,
		readonly isUncertain: boolean
	) {
		super(message);
	}
}

export async function removePlaylistSong(options: {
	request: typeof fetch;
	playlistId: string;
	trackId: string;
	signal: AbortSignal;
	isIllustrative: boolean;
}) {
	const { request, playlistId, trackId, signal, isIllustrative } = options;

	if (isIllustrative || !isUploadIntentId(playlistId) || !isUploadIntentId(trackId)) {
		throw new PlaylistRemovalError('This playlist cannot be changed.', false);
	}

	const tracksPath = `/api/playlists/${encodeURIComponent(playlistId)}/tracks`;
	let response: Response | undefined;

	try {
		response = await request(`${tracksPath}/${encodeURIComponent(trackId)}`, {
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
		throw new PlaylistRemovalError(`The song could not be removed (${response.status}).`, false);
	}

	// A lost confirmation may follow a committed deletion. Reconcile through a read, never a retry.
	try {
		const collection = await request(tracksPath, { cache: 'no-store', signal });
		const tracks: unknown = collection.ok ? await collection.json() : null;

		if (
			!Array.isArray(tracks) ||
			!tracks.every((track) => track && typeof track === 'object' && isUploadIntentId(track.id))
		) {
			throw new Error('Invalid playlist membership response.');
		}

		if (!tracks.some((track) => track.id === trackId)) {
			return;
		}
	} catch {
		throw new PlaylistRemovalError(
			'The removal result is uncertain. Refresh this playlist before trying again.',
			true
		);
	}

	throw new PlaylistRemovalError(
		'The song is still in the playlist. It has not been removed.',
		false
	);
}
