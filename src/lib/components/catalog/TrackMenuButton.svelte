<!-- Opens the track context menu on press, the same menu a right click opens. -->
<script lang="ts">
	import moreIcon from '@iconify-icons/material-symbols/more-vert';

	import IconButton from '#lib/components/ui/IconButton.svelte';
	import { CONTEXT_MENU_CLOSED_EVENT } from '#lib/utils/context-menu-dismissal';

	type Props = {
		title: string;
		disabled?: boolean;
	};

	let { title, disabled = false }: Props = $props();
	let isExpanded = $state(false);
	let wasExpandedOnPress = false;

	$effect(() => {
		const collapse = () => (isExpanded = false);
		window.addEventListener(CONTEXT_MENU_CLOSED_EVENT, collapse);

		return () => window.removeEventListener(CONTEXT_MENU_CLOSED_EVENT, collapse);
	});

	function open(event: MouseEvent) {
		event.stopPropagation();
		// The press already dismissed the menu, so a second press on the button only closes it.
		if (wasExpandedOnPress) {
			wasExpandedOnPress = false;

			return;
		}

		const button = event.currentTarget as HTMLButtonElement;
		const row =
			button.closest<HTMLElement>('[data-context-menu-kind]') ??
			button.parentElement?.querySelector<HTMLElement>('[data-context-menu-kind]');
		if (!row) {
			return;
		}

		const bounds = button.getBoundingClientRect();
		isExpanded = true;
		row.dispatchEvent(
			new MouseEvent('contextmenu', {
				bubbles: true,
				cancelable: true,
				clientX: Math.round(bounds.left),
				clientY: Math.round(bounds.bottom)
			})
		);
	}
</script>

<span class="track-menu" class:is-open={isExpanded}>
	<IconButton
		label={`Actions for ${title}`}
		icon={moreIcon}
		{disabled}
		aria-haspopup="menu"
		aria-expanded={isExpanded}
		onpointerdown={() => (wasExpandedOnPress = isExpanded)}
		onclick={open}
	/>
</span>

<style>
	/* Opacity instead of display none keeps the button in the tab order. Touch devices have no hover,
	   so they open the same menu with a long press. */
	.track-menu {
		display: inline-flex;
		opacity: 0;
		transition: opacity 120ms ease;
	}

	.track-menu:focus-within,
	.track-menu.is-open,
	:global([data-context-menu-kind]:hover .track-menu),
	:global(:has(> [data-context-menu-kind]):hover .track-menu) {
		opacity: 1;
	}

	@media (prefers-reduced-motion: reduce) {
		.track-menu {
			transition: none;
		}
	}
</style>
