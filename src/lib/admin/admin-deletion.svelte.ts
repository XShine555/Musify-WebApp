import { AdminAction } from '#lib/admin/admin-action.svelte.ts';
import { deleteAdminResource } from '#lib/admin/changes';
import type { AdminResourceKind } from '#lib/types/admin';

/** The item an administrator is deleting, the reason typed for it and the state of the request. */
export class AdminDeletion<Item> {
	target = $state.raw<Item | null>(null);
	reason = $state('');
	readonly action = new AdminAction();
	readonly kind: AdminResourceKind;
	#readId: (item: Item) => string;

	constructor(options: { kind: AdminResourceKind; readId: (item: Item) => string }) {
		this.kind = options.kind;
		this.#readId = options.readId;
	}

	open(item: Item): void {
		this.target = item;
		this.reason = '';
	}

	close(): void {
		this.target = null;
	}

	/** Deletes the target with the typed reason, then reports it through `onDeleted` and closes. */
	confirm(options: { onDeleted: (item: Item) => void }): void {
		const item = this.target;

		if (!item) {
			return;
		}

		const reason = this.reason.trim();
		const id = this.#readId(item);

		void this.action.run(async () => {
			await deleteAdminResource({ resource: { kind: this.kind, id }, reason });
			options.onDeleted(item);
			this.close();
		});
	}
}
