<script lang="ts">
	import { onMount, tick, type Snippet } from 'svelte';

	import { restoreFocus } from '#lib/utils/restore-focus';

	type Props = {
		role?: 'dialog' | 'alertdialog';
		labelledBy: string;
		describedBy?: string;
		/** Selector of the control that receives focus when the modal opens. Touch devices focus the dialog itself so no keyboard opens. */
		initialFocusSelector: string;
		/** A busy modal ignores Escape and backdrop clicks so a save in flight stays visible. */
		isBusy?: boolean;
		/** Fills the whole application area at compact widths instead of staying a card. */
		isFullscreenOnCompact?: boolean;
		/** Surface width. Any CSS length; the card never exceeds the viewport. */
		width: string;
		onRequestClose: () => void;
		children: Snippet;
	};

	let {
		role = 'dialog',
		labelledBy,
		describedBy,
		initialFocusSelector,
		isBusy = false,
		isFullscreenOnCompact = false,
		width,
		onRequestClose,
		children
	}: Props = $props();
	let dialogElement: HTMLDialogElement;
	let isTouchPrimary = $state(false);

	function requestClose() {
		if (!isBusy) {
			onRequestClose();
		}
	}

	onMount(() => {
		const trigger = document.activeElement;
		isTouchPrimary = window.matchMedia('(pointer: coarse)').matches;

		void tick().then(() => {
			dialogElement.showModal();

			if (!isTouchPrimary) {
				dialogElement.querySelector<HTMLElement>(initialFocusSelector)?.focus();
			}
		});

		return () => {
			if (dialogElement.open) {
				dialogElement.close();
			}

			void tick().then(() => restoreFocus(trigger));
		};
	});
</script>

<!-- showModal() gives the top layer, inert background, focus containment and stacking order. -->
<dialog
	bind:this={dialogElement}
	tabindex={isTouchPrimary ? -1 : undefined}
	autofocus={isTouchPrimary}
	{role}
	aria-labelledby={labelledBy}
	aria-describedby={describedBy}
	data-fullscreen-on-compact={isFullscreenOnCompact || undefined}
	style:--musify-modal-width={width}
	oncancel={(event) => {
		event.preventDefault();
		requestClose();
	}}
	onclick={(event) => {
		if (event.target === event.currentTarget) {
			requestClose();
		}
	}}
>
	<div class="surface">
		{@render children()}
	</div>
</dialog>

<style>
	dialog {
		box-sizing: border-box;
		width: min(var(--musify-modal-width), calc(100% - 2 * var(--musify-spacing-medium)));
		max-width: none;
		max-height: calc(100dvh - 2 * var(--musify-spacing-medium));
		padding: 0;
		overflow: visible;
		border: 0;
		background: transparent;
		color: var(--musify-color-text-primary);
		font: inherit;
		font-family: var(--musify-font-family-dm-sans), sans-serif;
		animation: var(--musify-motion-modal-in);
	}

	dialog::backdrop {
		background: var(--musify-modal-backdrop);
		backdrop-filter: var(--musify-modal-backdrop-filter);
		animation: var(--musify-motion-fade-in);
	}

	.surface {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-medium);
		max-height: calc(100dvh - 2 * var(--musify-spacing-medium));
		padding: var(--musify-spacing-large);
		overflow-y: auto;
		border-radius: var(--musify-radius-large);
		background: var(--musify-color-bg-surface);
		box-shadow: var(--musify-elevation-floating);
	}

	@container application (max-width: 1024px) {
		dialog[data-fullscreen-on-compact] {
			width: 100%;
			height: 100%;
			max-height: none;
		}

		dialog[data-fullscreen-on-compact]::backdrop {
			background: var(--musify-color-bg-base);
			backdrop-filter: none;
		}

		dialog[data-fullscreen-on-compact] .surface {
			height: 100%;
			max-height: none;
			border-radius: 0;
			background: var(--musify-color-bg-base);
			box-shadow: none;
		}
	}
</style>
