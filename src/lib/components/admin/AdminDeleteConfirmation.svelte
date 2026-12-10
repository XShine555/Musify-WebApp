<script lang="ts">
	import AlertModal from '#lib/components/ui/AlertModal.svelte';
	import TextField from '#lib/components/ui/TextField.svelte';
	import type { AdminResourceKind } from '#lib/types/admin';

	type Props = {
		name: string;
		kind: AdminResourceKind;
		reason?: string;
		isDeleting: boolean;
		onConfirm: () => void;
		onClose: () => void;
	};

	let { name, kind, reason = $bindable(''), isDeleting, onConfirm, onClose }: Props = $props();
</script>

<AlertModal
	title={`Delete ${name}?`}
	description={`This ${kind} will be deleted for everyone. This action cannot be undone.`}
	dismissLabel="Cancel"
	confirmLabel={isDeleting ? 'Deleting…' : 'Delete'}
	confirmTone="danger"
	isBusy={isDeleting}
	isConfirmDisabled={!reason.trim()}
	onDismiss={onClose}
	{onConfirm}
>
	<TextField
		label="Reason for deletion"
		placeholder={`Explain why this ${kind} needs to be deleted…`}
		isMultiline
		isRequired
		isDisabled={isDeleting}
		bind:value={reason}
	/>
	<p class="hint">The reason is required and recorded in the activity log.</p>
</AlertModal>

<style>
	.hint {
		margin: 0;
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-label);
		line-height: var(--musify-line-height-heading-small);
	}
</style>
