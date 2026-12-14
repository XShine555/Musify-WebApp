<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import Icon from '@iconify/svelte';
	import closeIcon from '@iconify-icons/material-symbols/close-rounded';
	import { restoreFocus } from '#lib/utils/restore-focus.ts';

	import Button from '#lib/components/ui/Button.svelte';

	const FOCUSABLE_SELECTOR =
		'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled])';

	type Props = {
		title: string;
		isBusy?: boolean;
		onClose: () => void;
		onSubmit: () => void;
		children: Snippet;
		actions: Snippet;
	};

	let { title, isBusy = false, onClose, onSubmit, children, actions }: Props = $props();
	let dialogElement = $state<HTMLDivElement>();
	const titleId = $props.id();

	// A save in flight keeps the dialog open so its result or error stays visible.
	function requestClose() {
		if (!isBusy) {
			onClose();
		}
	}

	function handleKeydown(event: KeyboardEvent) {
		// A nested control, such as an open dropdown, already handled this key.
		if (event.defaultPrevented) {
			return;
		}

		if (event.key === 'Escape') {
			event.preventDefault();
			requestClose();

			return;
		}

		if (event.key !== 'Tab' || !dialogElement) {
			return;
		}

		const focusable = [...dialogElement.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)];
		const first = focusable[0];
		const last = focusable[focusable.length - 1];
		if (!first || !last) {
			return;
		}

		if (event.shiftKey && document.activeElement === first) {
			event.preventDefault();
			last.focus();
		} else if (!event.shiftKey && document.activeElement === last) {
			event.preventDefault();
			first.focus();
		}
	}

	function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		onSubmit();
	}

	onMount(() => {
		const previouslyFocused = document.activeElement;
		dialogElement?.querySelector<HTMLElement>('input, textarea, select')?.focus();

		return () => {
			restoreFocus(previouslyFocused);
		};
	});
</script>

<svelte:window onkeydown={handleKeydown} />

<div
	class="backdrop"
	role="presentation"
	onclick={(event) => {
		if (event.target === event.currentTarget) {
			requestClose();
		}
	}}
>
	<div
		class="dialog"
		role="dialog"
		aria-modal="true"
		aria-labelledby={titleId}
		bind:this={dialogElement}
	>
		<header>
			<button class="compact-cancel" type="button" disabled={isBusy} onclick={requestClose}
				>Cancel</button
			>
			<h2 id={titleId}>{title}</h2>
			<button
				class="close"
				type="button"
				aria-label="Close"
				disabled={isBusy}
				onclick={requestClose}
			>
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
						onclick={requestClose}
					/>
				</span>
				{@render actions()}
			</footer>
		</form>
	</div>
</div>

<style>
	.backdrop {
		position: fixed;
		z-index: 20000;
		inset: 0;
		display: grid;
		place-items: center;
		padding: var(--musify-spacing-medium);
		background: var(--musify-modal-backdrop);
		backdrop-filter: var(--musify-modal-backdrop-filter);
		animation: var(--musify-motion-fade-in);
	}

	.dialog {
		--musify-edit-dialog-width: 560px;
		animation: var(--musify-motion-modal-in);
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-medium);
		width: var(--musify-edit-dialog-width);
		max-width: 100%;
		max-height: 100%;
		padding: var(--musify-spacing-large);
		overflow-y: auto;
		border-radius: var(--musify-radius-large);
		background: var(--musify-color-bg-surface);
		color: var(--musify-color-text-primary);
		font-family: var(--musify-font-family-dm-sans), sans-serif;
	}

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
		opacity: 0.6;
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
		opacity: 0.6;
	}

	.close {
		width: 32px;
		height: 32px;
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

	button:focus-visible {
		outline: var(--musify-focus-ring-width) solid var(--musify-color-accent-primary);
		outline-offset: var(--musify-focus-ring-offset);
	}

	@container application (max-width: 1024px) {
		.backdrop {
			padding: 0;
			background: var(--musify-color-bg-base);
			backdrop-filter: none;
		}

		.dialog {
			width: 100%;
			height: 100%;
			padding: var(--musify-spacing-large);
			border-radius: 0;
			background: var(--musify-color-bg-base);
		}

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
