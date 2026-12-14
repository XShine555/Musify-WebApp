<script lang="ts">
	import { onMount, type Snippet } from 'svelte';

	import Button from '#lib/components/ui/Button.svelte';
	import { focusDialog, trapTabFocus } from '#lib/utils/dialog-focus';

	type Props = {
		title: string;
		description: string;
		dismissLabel: string;
		confirmLabel: string;
		/** `danger` marks a destructive confirmation, such as a deletion. */
		confirmTone?: 'default' | 'danger';
		isBusy?: boolean;
		isConfirmDisabled?: boolean;
		onDismiss: () => void;
		onConfirm: () => void;
		children?: Snippet;
	};

	let {
		title,
		description,
		dismissLabel,
		confirmLabel,
		confirmTone = 'default',
		isBusy = false,
		isConfirmDisabled = false,
		onDismiss,
		onConfirm,
		children
	}: Props = $props();

	let modalElement = $state<HTMLDivElement>();
	const titleId = $props.id();
	const descriptionId = `${titleId}-description`;

	function requestDismiss() {
		if (!isBusy) {
			onDismiss();
		}
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			event.preventDefault();
			requestDismiss();

			return;
		}

		// Keep focus inside this modal, also when it opens above another dialog.
		if (event.key === 'Tab' && modalElement) {
			trapTabFocus(event, modalElement, { isStrict: true });
		}
	}

	onMount(() => focusDialog(modalElement, 'textarea, input, button:not([disabled])'));
</script>

<!-- Capture runs before a dialog underneath, so Escape closes only this modal. -->
<svelte:window onkeydowncapture={handleKeydown} />

<div
	class="backdrop musify-modal-backdrop"
	role="presentation"
	onclick={(event) => {
		if (event.target === event.currentTarget) {
			requestDismiss();
		}
	}}
>
	<div
		class="modal"
		role="alertdialog"
		aria-modal="true"
		aria-labelledby={titleId}
		aria-describedby={descriptionId}
		bind:this={modalElement}
	>
		<span class="icon" aria-hidden="true">!</span>
		<h2 id={titleId}>{title}</h2>
		<p id={descriptionId}>{description}</p>

		{#if children}
			<div class="content">
				{@render children()}
			</div>
		{/if}

		<div class="actions">
			<Button
				label={dismissLabel}
				size="medium"
				variant="secondary"
				disabled={isBusy}
				onclick={requestDismiss}
			/>
			<Button
				label={confirmLabel}
				size="medium"
				tone={confirmTone}
				disabled={isBusy || isConfirmDisabled}
				onclick={onConfirm}
			/>
		</div>
	</div>
</div>

<style>
	/* Layout and fade come from the shared `.musify-modal-backdrop` class in global.css. */
	.backdrop {
		--musify-modal-backdrop-z-index: var(--musify-z-index-alert);
	}

	.modal {
		--musify-alert-modal-width: 400px;
		--musify-alert-modal-icon-size: 48px;
		animation: var(--musify-motion-modal-in);
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--musify-spacing-medium);
		width: var(--musify-alert-modal-width);
		max-width: 100%;
		max-height: 100%;
		padding: var(--musify-spacing-large);
		overflow-y: auto;
		border-radius: var(--musify-radius-large);
		background: var(--musify-color-bg-surface);
		box-shadow: var(--musify-elevation-floating);
		color: var(--musify-color-text-primary);
	}

	.icon {
		display: grid;
		flex: 0 0 auto;
		place-items: center;
		width: var(--musify-alert-modal-icon-size);
		height: var(--musify-alert-modal-icon-size);
		border-radius: var(--musify-radius-fully-rounded);
		background: var(--musify-color-status-error-background);
		color: var(--musify-color-status-error);
		font-size: var(--musify-font-size-heading-small);
		font-weight: var(--musify-font-weight-semi-bold);
		line-height: var(--musify-line-height-metric);
	}

	h2 {
		font-size: var(--musify-font-size-heading-medium);
		font-weight: var(--musify-font-weight-semi-bold);
		line-height: var(--musify-line-height-size28);
	}

	h2,
	p {
		align-self: stretch;
		margin: 0;
		text-align: center;
	}

	p {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
	}

	.content {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
		align-self: stretch;
		text-align: start;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: var(--musify-spacing-small);
	}

	.actions :global(button:disabled) {
		cursor: not-allowed;
		opacity: var(--musify-disabled-opacity);
	}
</style>
