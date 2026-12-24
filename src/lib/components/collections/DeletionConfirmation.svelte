<script lang="ts">
	import type { DeletionFlow } from '#lib/collections/deletion-flow.svelte.ts';
	import AlertModal from '#lib/components/ui/AlertModal.svelte';

	type Props = {
		/** Shows the confirmation while the flow has a target. */
		flow: DeletionFlow;
		kind: 'playlist' | 'song' | 'album';
	};

	let { flow, kind }: Props = $props();

	const consequence = $derived(kind === 'album' ? 'Its songs stay in your library. ' : '');
</script>

{#if flow.target}
	<AlertModal
		title={`Delete ${flow.target.name}?`}
		description={`Are you sure you want to delete this ${kind}? ${consequence}This action cannot be undone.`}
		dismissLabel="Cancel"
		confirmLabel={flow.isBusy ? 'Deleting...' : `Delete ${kind}`}
		confirmTone="danger"
		isBusy={flow.isBusy}
		isConfirmDisabled={flow.isUncertain}
		onDismiss={() => flow.close()}
		onConfirm={() => void flow.confirm()}
	>
		{#if flow.errorMessage}
			<p class="error" role="alert">{flow.errorMessage}</p>
		{/if}
	</AlertModal>
{/if}

<style>
	.error {
		margin: 0;
		color: var(--musify-color-status-error);
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
		text-align: center;
	}
</style>
