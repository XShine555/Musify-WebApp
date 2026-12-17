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

	function findTrackRow(button: HTMLElement) {
		for (let container = button.parentElement; container; container = container.parentElement) {
			const row = container.matches('[data-context-menu-kind]')
				? container
				: container.querySelector<HTMLElement>(':scope > [data-context-menu-kind]');
			if (row) {
				return row;
			}
		}

		return null;
	}

	function open(event: MouseEvent) {
		event.stopPropagation();
		// The press already dismissed the menu, so a second press on the button only closes it.
		if (wasExpandedOnPress) {
			wasExpandedOnPress = false;

			return;
		}

		const button = event.currentTarget as HTMLButtonElement;
		const row = findTrackRow(button);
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

<span class="track-menu">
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
	/* Pointers with hover open the menu with a right click, so the button only exists on touch screens. */
	.track-menu {
		display: none;
	}

	@media (hover: none) {
		.track-menu {
			display: inline-flex;
		}
	}
</style>
