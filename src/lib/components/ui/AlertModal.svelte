<script lang="ts">
	import type { Snippet } from 'svelte';

	import Button from '#lib/components/ui/Button.svelte';
	import ModalFrame from '#lib/components/ui/ModalFrame.svelte';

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

	const ALERT_MODAL_WIDTH = '400px';
	const titleId = $props.id();
	const descriptionId = `${titleId}-description`;
</script>

<ModalFrame
	role="alertdialog"
	labelledBy={titleId}
	describedBy={descriptionId}
	initialFocusSelector="textarea, input, button:not([disabled])"
	{isBusy}
	width={ALERT_MODAL_WIDTH}
	onRequestClose={onDismiss}
>
	<div class="modal">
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
				onclick={onDismiss}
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
</ModalFrame>

<style>
	.modal {
		--musify-alert-modal-icon-size: 48px;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--musify-spacing-medium);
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
