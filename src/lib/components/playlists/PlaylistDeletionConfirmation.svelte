<script lang="ts">
	import AlertModal from '#lib/components/ui/AlertModal.svelte';

	type Props = {
		playlistName: string;
		isBusy: boolean;
		isUncertain: boolean;
		errorMessage: string;
		onConfirm: () => void;
		onClose: () => void;
	};

	let { playlistName, isBusy, isUncertain, errorMessage, onConfirm, onClose }: Props = $props();
</script>

<AlertModal
	title={`Delete ${playlistName}?`}
	description="Are you sure you want to delete this playlist? This action cannot be undone."
	dismissLabel="Cancel"
	confirmLabel={isBusy ? 'Deleting...' : 'Delete playlist'}
	confirmTone="danger"
	{isBusy}
	isConfirmDisabled={isUncertain}
	onDismiss={onClose}
	{onConfirm}
>
	{#if errorMessage}
		<p class="error" role="alert">{errorMessage}</p>
	{/if}
</AlertModal>

<style>
	.error {
		margin: 0;
		color: var(--musify-color-status-error);
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
		text-align: center;
	}
</style>
