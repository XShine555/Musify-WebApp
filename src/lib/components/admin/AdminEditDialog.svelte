<script lang="ts">
	import type { Snippet } from 'svelte';

	import Button from '#lib/components/ui/Button.svelte';
	import EditDialog from '#lib/components/ui/EditDialog.svelte';
	import TextField from '#lib/components/ui/TextField.svelte';

	type Props = {
		title: string;
		ownerLine?: string;
		reason?: string;
		reasonPlaceholder: string;
		/** Why saving is impossible, such as an illustrative item; `null` when it can save. */
		saveUnavailableReason: string | null;
		/** Whether every field the change needs is filled in and loaded. */
		isComplete: boolean;
		isSaving: boolean;
		onSave: () => void;
		onClose: () => void;
		children: Snippet;
	};

	let {
		title,
		ownerLine = '',
		reason = $bindable(''),
		reasonPlaceholder,
		saveUnavailableReason,
		isComplete,
		isSaving,
		onSave,
		onClose,
		children
	}: Props = $props();

	const canSave = $derived(
		saveUnavailableReason === null && isComplete && !isSaving && reason.trim() !== ''
	);

	function save() {
		if (canSave) {
			onSave();
		}
	}
</script>

<EditDialog {title} isBusy={isSaving} {onClose} onSubmit={save}>
	{#if ownerLine}
		<p class="owner">{ownerLine}</p>
	{/if}

	{@render children()}
	<TextField
		label="Reason for change"
		placeholder={reasonPlaceholder}
		isMultiline
		isRequired
		isDisabled={isSaving}
		bind:value={reason}
	/>
	<p class="hint">The reason is required and recorded in the activity log.</p>

	{#snippet actions()}
		<Button
			label={isSaving ? 'Saving…' : 'Save changes'}
			size="medium"
			type="submit"
			disabled={!canSave}
			title={saveUnavailableReason ?? undefined}
		/>
	{/snippet}
</EditDialog>

<style>
	.owner,
	.hint {
		margin: 0;
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-label);
		line-height: var(--musify-line-height-heading-small);
	}

	.owner {
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
	}
</style>
