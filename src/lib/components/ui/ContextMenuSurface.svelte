<script lang="ts" module>
	import type { SubmenuSide } from '#lib/utils/context-menu-position';

	export type ContextMenuController = {
		isSubmenuOpen: boolean;
		openSubmenu: () => Promise<void>;
		closeSubmenu: () => void;
		cancelSubmenuClose: () => void;
	};

	export type SubmenuPlacement = {
		anchorPosition: { left: number; top: number };
		side: SubmenuSide;
		topPx: number;
		onPointerEnter: () => void;
		onPointerLeave: () => void;
	};
</script>

<script lang="ts">
	import { onDestroy, onMount, tick, untrack, type Snippet } from 'svelte';

	import { SubmenuCloseTimer, watchMenuDismissal } from '#lib/utils/context-menu-dismissal';
	import { computeContextMenuPosition } from '#lib/utils/context-menu-position';
	import { navigateMenuItems } from '#lib/utils/menu-navigation';
	import { menuTransition } from '#lib/utils/menu-transition';

	type Props = {
		ariaLabel: string;
		menuId?: string;
		theme?: 'dark' | 'light';
		/** `roomy` is the album card menu, `compact` the track, playlist and mix menu. */
		appearance: 'compact' | 'roomy';
		anchor: { x: number; y: number };
		/** Distance between the pointer and the menu corner. */
		anchorOffsetPx: number;
		/** Whether the submenu trigger may open the submenu. */
		canOpenSubmenu: boolean;
		onClose: (options: { restoreFocus: boolean }) => void;
		children: Snippet<[ContextMenuController]>;
		submenu?: Snippet<[SubmenuPlacement]>;
	};

	let {
		ariaLabel,
		menuId,
		theme,
		appearance,
		anchor,
		anchorOffsetPx,
		canOpenSubmenu,
		onClose,
		children,
		submenu
	}: Props = $props();

	const SUBMENU_TRIGGER_SELECTOR = '[aria-haspopup="menu"]';
	const ENABLED_ITEM_SELECTOR = '[role="menuitem"]:not(:disabled):not([aria-disabled="true"])';
	const closeTimer = new SubmenuCloseTimer();

	let position = $state(
		untrack(() => ({ left: anchor.x + anchorOffsetPx, top: anchor.y + anchorOffsetPx }))
	);
	let submenuSide = $state<SubmenuSide>('right');
	let isSubmenuOpen = $state(false);
	let isPositioning = $state(true);
	let submenuTopPx = $state(0);
	let menuElement: HTMLDivElement | undefined = $state();

	const controller: ContextMenuController = {
		get isSubmenuOpen() {
			return isSubmenuOpen;
		},
		openSubmenu,
		closeSubmenu,
		cancelSubmenuClose: () => closeTimer.cancel()
	};

	onMount(() => {
		void placeAndFocus();
	});

	onDestroy(() => closeTimer.cancel());

	$effect(() => watchMenuDismissal({ menu: () => menuElement, onDismiss: onClose }));

	async function placeAndFocus() {
		updatePosition();
		isPositioning = false;
		await tick();

		const firstItem = menuElement?.querySelector<HTMLElement>(ENABLED_ITEM_SELECTOR);
		(firstItem ?? menuElement)?.focus();
	}

	function getSubmenuElement() {
		return menuElement?.querySelector<HTMLElement>(':scope > [role="menu"]') ?? null;
	}

	function updatePosition() {
		const menuBounds = menuElement?.getBoundingClientRect();
		if (!menuBounds) {
			return;
		}

		const submenuBounds = isSubmenuOpen ? getSubmenuElement()?.getBoundingClientRect() : undefined;
		const result = computeContextMenuPosition({
			viewport: { width: window.innerWidth, height: window.innerHeight },
			menu: menuBounds,
			submenu: submenuBounds ?? null,
			desired: {
				left: anchor.x + anchorOffsetPx,
				leftWhenSubmenuOnLeft: anchor.x - anchorOffsetPx - menuBounds.width,
				top: anchor.y + anchorOffsetPx
			}
		});

		if (result.submenuSide) {
			submenuSide = result.submenuSide;
		}

		position = { left: result.left, top: result.top };
	}

	function closeSubmenu() {
		closeTimer.cancel();
		isSubmenuOpen = false;
	}

	function scheduleSubmenuClose() {
		if (!isSubmenuOpen) {
			closeTimer.cancel();

			return;
		}

		closeTimer.schedule(() => {
			isSubmenuOpen = false;
		});
	}

	async function openSubmenu() {
		closeTimer.cancel();
		if (!canOpenSubmenu) {
			return;
		}

		submenuTopPx =
			menuElement?.querySelector<HTMLElement>(SUBMENU_TRIGGER_SELECTOR)?.offsetTop ?? 0;
		isPositioning = true;
		isSubmenuOpen = true;
		await tick();
		updatePosition();
		await tick();
		isPositioning = false;
	}

	function focusSubmenuTrigger() {
		menuElement?.querySelector<HTMLElement>(SUBMENU_TRIGGER_SELECTOR)?.focus();
	}

	async function handleKeydown(event: KeyboardEvent) {
		if (!menuElement) {
			return;
		}

		if (event.key === 'Escape') {
			event.preventDefault();
			if (isSubmenuOpen) {
				closeSubmenu();
				focusSubmenuTrigger();
			} else {
				onClose({ restoreFocus: true });
			}

			return;
		}

		if (navigateMenuItems(event, menuElement)) {
			return;
		}

		if (
			event.key === 'ArrowRight' &&
			document.activeElement?.getAttribute('aria-haspopup') === 'menu'
		) {
			event.preventDefault();
			await openSubmenu();
			getSubmenuElement()?.querySelector<HTMLElement>(ENABLED_ITEM_SELECTOR)?.focus();
		} else if (event.key === 'ArrowLeft' && isSubmenuOpen) {
			event.preventDefault();
			closeSubmenu();
			focusSubmenuTrigger();
		}
	}
</script>

<div
	bind:this={menuElement}
	id={menuId}
	class="surface"
	data-appearance={appearance}
	data-theme={theme}
	in:menuTransition|global={{ offsetY: 0 }}
	out:menuTransition|global={{ offsetY: 0 }}
	role="menu"
	tabindex="-1"
	aria-label={ariaLabel}
	style:left="{position.left}px"
	style:top="{position.top}px"
	style:visibility={isPositioning ? 'hidden' : 'visible'}
	onpointerenter={() => closeTimer.cancel()}
	onpointerleave={scheduleSubmenuClose}
	onkeydown={handleKeydown}
>
	{@render children(controller)}

	{#if isSubmenuOpen && submenu}
		{@render submenu({
			anchorPosition: position,
			side: submenuSide,
			topPx: submenuTopPx,
			onPointerEnter: () => closeTimer.cancel(),
			onPointerLeave: scheduleSubmenuClose
		})}
	{/if}
</div>

<style>
	.surface {
		--musify-context-menu-width: 240px;

		position: fixed;
		z-index: var(--musify-z-index-context-menu);
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		width: var(--musify-context-menu-width);
		padding: var(--musify-spacing-extra-small);
		border: 0;
		border-radius: var(--musify-radius-medium);
		background-color: var(--musify-color-bg-dropdown);
		box-shadow: none;
		font-family: var(--musify-font-family-dm-sans), sans-serif;
	}

	.surface[data-appearance='roomy'] {
		--musify-context-menu-roomy-padding: 6px;

		padding: var(--musify-context-menu-roomy-padding);
		border-radius: var(--musify-radius-large);
	}
</style>
