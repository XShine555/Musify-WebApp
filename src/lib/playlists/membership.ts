import { isUuid } from '#lib/data/ids';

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

	if (isIllustrative || !isUuid(playlistId) || !isUuid(trackId)) {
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
			!tracks.every((track) => track && typeof track === 'object' && isUuid(track.id))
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

export async function addPlaylistTracks(options: {
	request: typeof fetch;
	playlistId: string;
	trackIds: readonly string[];
	signal: AbortSignal;
}) {
	const { request, playlistId, trackIds, signal } = options;
	const response = await request(`/api/playlists/${encodeURIComponent(playlistId)}/tracks`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ trackIds }),
		cache: 'no-store',
		signal
	});

	if (!response.ok) {
		throw new Error('The song could not be added to the playlist.');
	}
}

export async function addPlaylistAlbum(options: {
	request: typeof fetch;
	playlistId: string;
	albumId: string;
	signal: AbortSignal;
}) {
	const { request, playlistId, albumId, signal } = options;
	const response = await request(
		`/api/playlists/${encodeURIComponent(playlistId)}/albums/${encodeURIComponent(albumId)}`,
		{ method: 'POST', cache: 'no-store', signal }
	);

	if (!response.ok) {
		throw new Error('The album could not be added to the playlist.');
	}
}
