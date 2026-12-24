import type { MutationCoordinator } from '#lib/collections/mutations.svelte.ts';
import { MutationError } from '#lib/utils/mutation';

type DeletionTarget = { id: string; name: string };

type DeletionFlowOptions = {
	/** Deletes the item with this id; it throws a `MutationError` when that did not happen. */
	deleteItem: (id: string) => Promise<void>;
	coordinator: MutationCoordinator;
	signal: AbortSignal;
	/** Runs after a confirmed deletion, once the confirmation is closed, to navigate or refresh. */
	onDeleted: (target: DeletionTarget) => Promise<void> | void;
};

const UNCERTAIN_MESSAGE = 'The deletion result is uncertain. Refresh the page before trying again.';
const IN_PROGRESS_MESSAGE = 'A deletion is already in progress.';
const FAILURE_MESSAGE = 'It could not be deleted.';

/**
 * Owns the state of one deletion confirmation and its mutation bookkeeping. An uncertain
 * result is never retried: the shared coordinator keeps it locked until the page is refreshed.
 */
export class DeletionFlow {
	target = $state<DeletionTarget | null>(null);
	errorMessage = $state('');
	isRequestPending = $state(false);

	readonly isBusy = $derived(this.isRequestPending || this.status === 'pending');
	readonly isUncertain = $derived(this.status === 'uncertain');

	constructor(private readonly options: DeletionFlowOptions) {}

	private get status() {
		return this.target ? this.options.coordinator.status('delete', this.target.id) : null;
	}

	open(target: DeletionTarget): void {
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
		const { coordinator, deleteItem, signal, onDeleted } = this.options;
		const target = this.target;
		if (!target || this.isBusy || this.isUncertain) {
			return;
		}

		if (!coordinator.begin('delete', target.id)) {
			return;
		}

		this.isRequestPending = true;
		this.errorMessage = '';

		try {
			await deleteItem(target.id);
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
