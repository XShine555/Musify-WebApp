/**
 * One administrator action, such as saving a change or deleting an item, with the busy and
 * failed states its dialogs show. A failed action can run again from the error modal.
 */
export class AdminAction {
	isBusy = $state(false);
	hasFailed = $state(false);
	#lastAction: (() => Promise<void>) | null = null;

	async run(action: () => Promise<void>): Promise<void> {
		if (this.isBusy) {
			return;
		}

		this.#lastAction = action;
		this.isBusy = true;
		this.hasFailed = false;

		try {
			await action();
		} catch (cause) {
			this.hasFailed = true;
			console.error('The administration action failed.', cause);
		} finally {
			this.isBusy = false;
		}
	}

	retry(): Promise<void> {
		return this.#lastAction ? this.run(this.#lastAction) : Promise.resolve();
	}

	dismissFailure(): void {
		this.hasFailed = false;
	}
}
