import { removePlaylistSong } from '#lib/playlists/membership';
import type { PlaylistMutationCoordinator } from '#lib/playlists/mutations.svelte.ts';
import { MutationError } from '#lib/utils/mutation';

type PlaylistRemovalTarget = { playlistId: string; trackId: string };

type PlaylistRemovalOutcome = 'removed' | 'failed' | 'skipped';

type PlaylistTrackRemovalFlowOptions = {
	request: typeof fetch;
	coordinator: PlaylistMutationCoordinator;
	signal: AbortSignal;
	isIllustrative: () => boolean;
	/** Runs after a confirmed removal, for example to refresh the playlists. */
	onRemoved: (target: PlaylistRemovalTarget) => Promise<void> | void;
};

const FAILURE_MESSAGE = 'The song could not be removed from the playlist.';

/**
 * Owns the state of removing one song from a playlist and its mutation bookkeeping. An uncertain
 * result is never retried: the shared coordinator keeps that song locked until the page is refreshed.
 */
export class PlaylistTrackRemovalFlow {
	pendingTrackId = $state<string | null>(null);
	errorMessage = $state('');

	readonly isBusy = $derived(this.pendingTrackId !== null);

	constructor(private readonly options: PlaylistTrackRemovalFlowOptions) {}

	async remove(target: PlaylistRemovalTarget): Promise<PlaylistRemovalOutcome> {
		const { coordinator, request, signal, isIllustrative, onRemoved } = this.options;
		const { playlistId, trackId } = target;
		if (isIllustrative() || !coordinator.begin('remove', playlistId, trackId)) {
			return 'skipped';
		}

		this.pendingTrackId = trackId;
		this.errorMessage = '';

		try {
			await removePlaylistSong({
				request,
				playlistId,
				trackId,
				signal,
				isIllustrative: isIllustrative()
			});
			coordinator.complete('remove', playlistId, trackId);
			await onRemoved(target);

			return 'removed';
		} catch (failure) {
			const isUncertain =
				(failure instanceof MutationError && failure.isUncertain) || signal.aborted;
			if (isUncertain) {
				coordinator.markUncertain('remove', playlistId, trackId);
			} else {
				coordinator.complete('remove', playlistId, trackId);
			}

			if (!signal.aborted) {
				this.errorMessage = failure instanceof Error ? failure.message : FAILURE_MESSAGE;
			}

			return 'failed';
		} finally {
			this.pendingTrackId = null;
		}
	}
}
