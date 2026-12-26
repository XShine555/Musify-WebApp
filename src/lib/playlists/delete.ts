import { isUuid } from '#lib/data/ids';
import { MutationError } from '#lib/utils/mutation';

export async function deletePlaylist(options: {
	request: typeof fetch;
	playlistId: string;
	signal: AbortSignal;
}) {
	const { request, playlistId, signal } = options;

	if (!isUuid(playlistId)) {
		throw new MutationError('This playlist cannot be deleted.', false);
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

	const isGoneOrBeingRemoved = response?.status === 404 || response?.status === 409;

	if (response && !isGoneOrBeingRemoved && response.status < 500) {
		throw new MutationError(`The playlist could not be deleted (${response.status}).`, false);
	}

	// A lost confirmation may follow a committed deletion, and 409 means one is under way. Reconcile
	// through a read, never a retry.
	try {
		const collection = await request('/api/playlists', { cache: 'no-store', signal });
		const playlistIds: unknown = collection.ok ? await collection.json() : null;

		if (!Array.isArray(playlistIds) || !playlistIds.every(isUuid)) {
			throw new Error('Invalid playlist collection response.');
		}

		if (!playlistIds.includes(playlistId)) {
			return;
		}
	} catch {
		throw new MutationError(
			'The deletion result is uncertain. Refresh the page before trying again.',
			true
		);
	}

	throw new MutationError('The playlist is still in your library. It has not been deleted.', false);
}
