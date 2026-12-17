<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon from '@iconify/svelte';
	import closeIcon from '@iconify-icons/material-symbols/close-rounded';

	import Button from '#lib/components/ui/Button.svelte';
	import ModalFrame from '#lib/components/ui/ModalFrame.svelte';

	type Props = {
		title: string;
		isBusy?: boolean;
		onClose: () => void;
		onSubmit: () => void;
		children: Snippet;
		actions: Snippet;
	};

	let { title, isBusy = false, onClose, onSubmit, children, actions }: Props = $props();
	const EDIT_DIALOG_WIDTH = '560px';
	const titleId = $props.id();

	function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		onSubmit();
	}
</script>

<ModalFrame
	labelledBy={titleId}
	initialFocusSelector="input:not([hidden]), textarea, select"
	{isBusy}
	isFullscreenOnCompact
	width={EDIT_DIALOG_WIDTH}
	onRequestClose={onClose}
>
	<header>
		<button class="compact-cancel" type="button" disabled={isBusy} onclick={onClose}>Cancel</button>
		<h2 id={titleId}>{title}</h2>
		<button class="close" type="button" aria-label="Close" disabled={isBusy} onclick={onClose}>
			<Icon icon={closeIcon} aria-hidden="true" />
		</button>
	</header>

	<form onsubmit={handleSubmit}>
		<div class="body">
			{@render children()}
		</div>

		<footer>
			<span class="cancel-action">
				<Button
					label="Cancel"
					size="medium"
					variant="secondary"
					disabled={isBusy}
					onclick={onClose}
				/>
			</span>
			{@render actions()}
		</footer>
	</form>
</ModalFrame>

<style>
	header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--musify-spacing-medium);
	}

	h2 {
		margin: 0;
		font-size: var(--musify-font-size-heading-medium);
		font-weight: var(--musify-font-weight-semi-bold);
		line-height: var(--musify-line-height-size28);
	}

	form,
	.body {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-medium);
		min-width: 0;
	}

	footer {
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: var(--musify-spacing-small);
	}

	footer :global(button:disabled) {
		cursor: not-allowed;
		opacity: var(--musify-disabled-opacity);
	}

	.cancel-action {
		display: contents;
	}

	.close,
	.compact-cancel {
		display: inline-grid;
		place-items: center;
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--musify-color-text-primary);
		font: inherit;
		cursor: pointer;
	}

	.close:disabled,
	.compact-cancel:disabled {
		cursor: not-allowed;
		opacity: var(--musify-disabled-opacity);
	}

	.close {
		width: var(--musify-icon-action-size);
		height: var(--musify-icon-action-size);
		border-radius: var(--musify-radius-fully-rounded);
	}

	.close:not(:disabled):hover {
		background: var(--musify-color-bg-hover);
	}

	.close :global(svg) {
		width: var(--musify-icon-size-default);
		height: var(--musify-icon-size-default);
	}

	.compact-cancel {
		display: none;
		font-size: var(--musify-font-size-label);
	}

	@container application (max-width: 1024px) {
		header {
			display: grid;
			grid-template-columns: 1fr auto 1fr;
		}

		h2 {
			grid-column: 2;
			font-size: var(--musify-font-size-medium);
		}

		.compact-cancel {
			display: inline-grid;
			grid-column: 1;
			justify-self: start;
		}

		.close,
		.cancel-action {
			display: none;
		}

		form {
			flex: 1;
		}

		footer {
			--musify-button-width: 100%;
			flex-direction: column-reverse;
			justify-content: stretch;
			margin-top: auto;
		}
	}
</style>
