<script lang="ts">
	import Icon from '@iconify/svelte';
	import closeIcon from '@iconify-icons/material-symbols/close';
	import Button from '#lib/components/ui/Button.svelte';

	type Props = {
		playlistName: string;
		isBusy: boolean;
		isUncertain: boolean;
		errorMessage: string;
		onConfirm: () => void;
		onClose: () => void;
	};

	let { playlistName, isBusy, isUncertain, errorMessage, onConfirm, onClose }: Props = $props();

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape' && !isBusy) {
			event.preventDefault();
			onClose();
		}
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<div
	class="backdrop"
	role="presentation"
	onclick={(event) => {
		if (event.target === event.currentTarget && !isBusy) onClose();
	}}
>
	<div
		class="modal"
		role="alertdialog"
		aria-modal="true"
		aria-labelledby="playlist-deletion-heading"
		aria-describedby="playlist-deletion-description"
	>
		<section>
			<header>
				<h2 id="playlist-deletion-heading">Delete {playlistName}?</h2>
				<button
					class="close"
					type="button"
					aria-label="Close delete playlist dialog"
					disabled={isBusy}
					onclick={onClose}><Icon icon={closeIcon} width="24" height="24" /></button
				>
			</header>

			<p id="playlist-deletion-description">
				Are you sure you want to delete this playlist? This action cannot be undone.
			</p>

			{#if errorMessage}
				<p class="error" role="alert">{errorMessage}</p>
			{/if}

			<footer>
				<Button
					label="Cancel"
					size="medium"
					variant="secondary"
					disabled={isBusy}
					onclick={onClose}
				/>
				<button class="delete" type="button" disabled={isBusy || isUncertain} onclick={onConfirm}
					>{isBusy ? 'Deleting...' : 'Delete playlist'}</button
				>
			</footer>
		</section>
	</div>
</div>

<style>
	.backdrop {
		position: fixed;
		z-index: 20000;
		inset: 0;
		display: grid;
		place-items: center;
		padding: 16px;
		background: var(--musify-modal-backdrop);
		backdrop-filter: blur(3px);
	}
	.modal {
		box-sizing: border-box;
		width: 480px;
		max-width: calc(100vw - 48px);
		padding: var(--musify-spacing-large) var(--musify-spacing-extra-large);
		border: 0;
		border-radius: var(--musify-radius-large);
		background: var(--musify-color-bg-surface);
		color: var(--musify-color-text-primary);
		font-family: var(--musify-font-family-dm-sans), sans-serif;
		font-size: var(--musify-font-size-medium);
	}
	section {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-medium);
	}
	header {
		display: flex;
		min-height: 28px;
		align-items: center;
		justify-content: space-between;
		gap: var(--musify-spacing-extra-small);
	}
	h2,
	p {
		margin: 0;
	}
	h2 {
		font-size: var(--musify-font-size-heading-medium);
		font-weight: 600;
		line-height: var(--musify-line-height-size28);
	}
	p {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
	}
	button {
		font: inherit;
	}
	.close {
		display: grid;
		place-items: center;
		flex-shrink: 0;
		border: 0;
		padding: 0;
		background: transparent;
		color: var(--musify-color-text-secondary);
	}
	footer {
		display: flex;
		justify-content: flex-end;
		gap: var(--musify-spacing-extra-small);
	}
	.delete {
		box-sizing: border-box;
		min-height: 40px;
		border: 0;
		border-radius: var(--musify-radius-fully-rounded);
		padding: var(--musify-spacing-compact) var(--musify-spacing-medium);
		background: var(--musify-color-status-error);
		color: var(--musify-color-text-on-accent);
		font-family: var(--musify-font-family-dm-sans), sans-serif;
		font-size: var(--musify-font-size-label);
		font-weight: 500;
		line-height: var(--musify-line-height-heading-small);
		white-space: nowrap;
	}
	.error {
		color: var(--musify-color-status-error);
	}
	button:disabled {
		cursor: not-allowed;
		opacity: 0.6;
	}
	button:focus-visible {
		outline: 2px solid var(--musify-color-accent-primary);
		outline-offset: 2px;
	}
</style>
