import { deletePlaylist } from '#lib/playlists/delete';
import type { PlaylistMutationCoordinator } from '#lib/playlists/mutations.svelte.ts';
import { MutationError } from '#lib/utils/mutation';

type PlaylistDeletionTarget = { id: string; name: string };

type PlaylistDeletionFlowOptions = {
	request: typeof fetch;
	coordinator: PlaylistMutationCoordinator;
	signal: AbortSignal;
	isIllustrative: () => boolean;
	/** Runs after a confirmed deletion, once the confirmation is closed, to navigate or refresh. */
	onDeleted: (target: PlaylistDeletionTarget) => Promise<void> | void;
};

const UNCERTAIN_MESSAGE = 'The deletion result is uncertain. Refresh the page before trying again.';
const IN_PROGRESS_MESSAGE = 'A deletion is already in progress.';
const FAILURE_MESSAGE = 'The playlist could not be deleted.';

/**
 * Owns the state of the playlist deletion confirmation and its mutation bookkeeping. An uncertain
 * result is never retried: the shared coordinator keeps it locked until the page is refreshed.
 */
export class PlaylistDeletionFlow {
	target = $state<PlaylistDeletionTarget | null>(null);
	errorMessage = $state('');
	isRequestPending = $state(false);

	readonly isBusy = $derived(this.isRequestPending || this.status === 'pending');
	readonly isUncertain = $derived(this.status === 'uncertain');

	constructor(private readonly options: PlaylistDeletionFlowOptions) {}

	private get status() {
		return this.target ? this.options.coordinator.status('delete', this.target.id) : null;
	}

	open(target: PlaylistDeletionTarget): void {
		const status = this.options.coordinator.status('delete', target.id);
		if (status === 'uncertain') {
			this.errorMessage = UNCERTAIN_MESSAGE;
		} else {
			this.errorMessage = status === 'pending' ? IN_PROGRESS_MESSAGE : '';
		}

		this.target = target;
	}

	close(): void {
		if (!this.isBusy) {
			this.target = null;
		}
	}

	async confirm(): Promise<void> {
		const { coordinator, request, signal, isIllustrative, onDeleted } = this.options;
		const target = this.target;
		if (!target || this.isBusy || this.isUncertain || isIllustrative()) {
			return;
		}

		if (!coordinator.begin('delete', target.id)) {
			return;
		}

		this.isRequestPending = true;
		this.errorMessage = '';

		try {
			await deletePlaylist({
				request,
				playlistId: target.id,
				signal,
				isIllustrative: isIllustrative()
			});
		} catch (failure) {
			const isUncertain =
				(failure instanceof MutationError && failure.isUncertain) || signal.aborted;
			if (isUncertain) {
				coordinator.markUncertain('delete', target.id);
			} else {
				coordinator.complete('delete', target.id);
			}

			if (!signal.aborted) {
				this.errorMessage = failure instanceof Error ? failure.message : FAILURE_MESSAGE;
			}

			this.isRequestPending = false;

			return;
		}

		coordinator.complete('delete', target.id);
		this.isRequestPending = false;
		this.target = null;
		await onDeleted(target);
	}
}
