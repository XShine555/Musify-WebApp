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
		saveUnavailableReason: string;
		onClose: () => void;
		children: Snippet;
	};

	let {
		title,
		ownerLine = '',
		reason = $bindable(''),
		reasonPlaceholder,
		saveUnavailableReason,
		onClose,
		children
	}: Props = $props();
</script>

<EditDialog {title} {onClose} onSubmit={() => {}}>
	{#if ownerLine}
		<p class="owner">{ownerLine}</p>
	{/if}

	{@render children()}
	<TextField
		label="Reason for change"
		placeholder={reasonPlaceholder}
		isMultiline
		isRequired
		bind:value={reason}
	/>
	<p class="hint">The reason is required and recorded in the activity log.</p>

	{#snippet actions()}
		<Button
			label="Save changes"
			size="medium"
			type="submit"
			disabled
			title={saveUnavailableReason}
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
