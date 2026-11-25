<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import Icon from '@iconify/svelte';
	import closeIcon from '@iconify-icons/material-symbols/close-rounded';

	import AdminTextInput from '#lib/components/admin/AdminTextInput.svelte';
	import Button from '#lib/components/ui/Button.svelte';

	const FOCUSABLE_SELECTOR =
		'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled])';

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
	let dialogElement = $state<HTMLDivElement>();
	const titleId = $props.id();

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			event.preventDefault();
			onClose();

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

	onMount(() => {
		const previouslyFocused = document.activeElement;
		dialogElement?.querySelector<HTMLElement>('input, textarea, select')?.focus();

		return () => {
			if (previouslyFocused instanceof HTMLElement) {
				previouslyFocused.focus();
			}
		};
	});
</script>

<svelte:window onkeydown={handleKeydown} />

<div
	class="backdrop"
	role="presentation"
	onclick={(event) => {
		if (event.target === event.currentTarget) {
			onClose();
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
			<button class="compact-cancel" type="button" onclick={onClose}>Cancel</button>
			<h2 id={titleId}>{title}</h2>
			<button class="close" type="button" aria-label="Close" onclick={onClose}>
				<Icon icon={closeIcon} aria-hidden="true" />
			</button>
		</header>

		<form onsubmit={(event) => event.preventDefault()}>
			{#if ownerLine}
				<p class="owner">{ownerLine}</p>
			{/if}

			<div class="fields">
				{@render children()}
				<AdminTextInput
					label="Reason for change"
					placeholder={reasonPlaceholder}
					isMultiline
					isRequired
					bind:value={reason}
				/>
			</div>
			<p class="hint">The reason is required and recorded in the activity log.</p>

			<footer>
				<span class="cancel-action">
					<Button label="Cancel" size="medium" variant="secondary" onclick={onClose} />
				</span>
				<Button
					label="Save changes"
					size="medium"
					type="submit"
					disabled
					title={saveUnavailableReason}
				/>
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
		backdrop-filter: blur(3px);
		animation: var(--musify-motion-fade-in);
	}

	.dialog {
		animation: var(--musify-motion-modal-in);
		--musify-admin-dialog-width: 560px;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-medium);
		width: var(--musify-admin-dialog-width);
		max-width: 100%;
		max-height: 100%;
		padding: var(--musify-spacing-extra-large);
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

	form {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-medium);
		min-width: 0;
	}

	.fields {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-medium);
	}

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

	footer {
		display: flex;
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

	.close {
		width: 28px;
		height: 28px;
	}

	.close :global(svg) {
		width: 20px;
		height: 20px;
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
			padding: var(--musify-spacing-medium) var(--musify-spacing-large) var(--musify-spacing-large);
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

		.hint {
			margin-bottom: auto;
		}

		footer {
			--musify-button-width: 100%;
			justify-content: stretch;
		}
	}
</style>
