<script lang="ts" generics="Item">
	import type { AdminDeletion } from '#lib/admin/admin-deletion.svelte.ts';
	import AdminFailureModal from '#lib/components/admin/AdminFailureModal.svelte';
	import AlertModal from '#lib/components/ui/AlertModal.svelte';
	import TextField from '#lib/components/ui/TextField.svelte';

	type Props = {
		deletion: AdminDeletion<Item>;
		readName: (item: Item) => string;
		onDeleted: (item: Item) => void;
	};

	let { deletion, readName, onDeleted }: Props = $props();

	const { action, kind } = $derived(deletion);
</script>

{#if deletion.target}
	<AlertModal
		title={`Delete ${readName(deletion.target)}?`}
		description={`This ${kind} will be deleted for everyone. This action cannot be undone.`}
		dismissLabel="Cancel"
		confirmLabel={action.isBusy ? 'Deleting…' : 'Delete'}
		confirmTone="danger"
		isBusy={action.isBusy}
		isConfirmDisabled={!deletion.reason.trim()}
		onDismiss={() => deletion.close()}
		onConfirm={() => deletion.confirm({ onDeleted })}
	>
		<TextField
			label="Reason for deletion"
			placeholder={`Explain why this ${kind} needs to be deleted…`}
			isMultiline
			isRequired
			isDisabled={action.isBusy}
			bind:value={deletion.reason}
		/>
		<p class="hint">The reason is required and recorded in the activity log.</p>
	</AlertModal>
{/if}

<AdminFailureModal {action} />

<style>
	.hint {
		margin: 0;
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-label);
		line-height: var(--musify-line-height-heading-small);
	}
</style>
