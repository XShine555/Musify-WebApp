<script lang="ts">
	import { onDestroy, onMount, tick, untrack } from 'svelte';
	import Icon from '@iconify/svelte';
	import rightIcon from '@iconify-icons/ant-design/right-outlined';
	import playNextIcon from '@iconify-icons/material-symbols/format-list-bulleted-add';
	import queueIcon from '@iconify-icons/material-symbols/playlist-add';

	import PlaylistPicker from '#lib/components/playlists/PlaylistPicker.svelte';
	import type { Playlist } from '#lib/data/playlists';
	import { SubmenuCloseTimer, watchMenuDismissal } from '#lib/utils/context-menu-dismissal';
	import { computeContextMenuPosition, type SubmenuSide } from '#lib/utils/context-menu-position';
	import { navigateMenuItems } from '#lib/utils/menu-navigation';
	import { menuTransition } from '#lib/utils/menu-transition';

	type Props = {
		albumTitle: string;
		playlists: readonly Playlist[];
		isIllustrative: boolean;
		menuId: string;
		anchor: { x: number; y: number };
		pendingPlaylistId: string | null;
		onAddToPlaylist: (playlistId: string) => void;
		onClose: (options: { restoreFocus: boolean }) => void;
	};

	let {
		albumTitle,
		playlists,
		isIllustrative,
		menuId,
		anchor,
		pendingPlaylistId,
		onAddToPlaylist,
		onClose
	}: Props = $props();

	const closeTimer = new SubmenuCloseTimer();

	let position = $state(untrack(() => ({ left: anchor.x, top: anchor.y })));
	let submenuSide = $state<SubmenuSide>('right');
	let isPlaylistPickerOpen = $state(false);
	let playlistPickerTop = $state(0);
	let menuElement: HTMLDivElement | undefined = $state();
	let playlistPickerElement: HTMLDivElement | undefined = $state();

	onMount(() => {
		updatePosition();

		const firstMenuItem = menuElement?.querySelector<HTMLButtonElement>(
			'[role="menuitem"]:not(:disabled):not([aria-disabled="true"])'
		);
		const menu = menuElement?.querySelector<HTMLElement>('[role="menu"]');
		(firstMenuItem ?? menu)?.focus();
	});

	onDestroy(() => closeTimer.cancel());

	$effect(() => watchMenuDismissal({ menu: () => menuElement, onDismiss: onClose }));

	function updatePosition() {
		const menuBounds = menuElement?.getBoundingClientRect();
		if (!menuBounds) {
			return;
		}

		const pickerBounds = isPlaylistPickerOpen
			? playlistPickerElement?.getBoundingClientRect()
			: undefined;
		const result = computeContextMenuPosition({
			viewport: { width: window.innerWidth, height: window.innerHeight },
			menu: menuBounds,
			submenu: pickerBounds ?? null,
			desired: {
				left: menuBounds.left,
				leftWhenSubmenuOnLeft: menuBounds.left,
				top: menuBounds.top
			}
		});

		position = { left: result.left, top: result.top };
		submenuSide = result.submenuSide ?? 'right';
	}

	async function handleMenuKeydown(event: KeyboardEvent) {
		if (!menuElement) {
			return;
		}

		if (event.key === 'Escape') {
			event.preventDefault();
			if (isPlaylistPickerOpen) {
				closePlaylistPicker();
				menuElement.querySelector<HTMLButtonElement>('.playlist-action')?.focus();
			} else {
				onClose({ restoreFocus: true });
			}

			return;
		}

		if (navigateMenuItems(event, menuElement)) {
			return;
		}

		const activeElement = document.activeElement;
		if (
			event.key === 'ArrowRight' &&
			activeElement instanceof HTMLElement &&
			activeElement.getAttribute('aria-haspopup') === 'menu'
		) {
			event.preventDefault();
			await openPlaylistPicker();
			playlistPickerElement
				?.querySelector<HTMLElement>('[role="menuitem"]:not(:disabled):not([aria-disabled="true"])')
				?.focus();

			return;
		}

		if (
			event.key === 'ArrowLeft' &&
			isPlaylistPickerOpen &&
			activeElement instanceof Node &&
			playlistPickerElement?.contains(activeElement)
		) {
			event.preventDefault();
			closePlaylistPicker();
			menuElement.querySelector<HTMLButtonElement>('.playlist-action')?.focus();
		}
	}

	function closePlaylistPicker() {
		closeTimer.cancel();
		isPlaylistPickerOpen = false;
	}

	function schedulePlaylistPickerClose() {
		if (!isPlaylistPickerOpen) {
			closeTimer.cancel();

			return;
		}

		closeTimer.schedule(() => {
			isPlaylistPickerOpen = false;
		});
	}

	async function openPlaylistPicker() {
		closeTimer.cancel();
		if (playlists.length && pendingPlaylistId === null) {
			const playlistTrigger = menuElement?.querySelector<HTMLElement>('.playlist-action');
			playlistPickerTop = playlistTrigger?.offsetTop ?? 0;
			isPlaylistPickerOpen = true;
			await tick();
			updatePosition();
		}
	}
</script>

<div
	class="menu-positioner"
	in:menuTransition|global={{ offsetY: 0 }}
	out:menuTransition|global={{ offsetY: 0 }}
	role="presentation"
	onpointerenter={() => closeTimer.cancel()}
	onpointerleave={schedulePlaylistPickerClose}
	onkeydown={handleMenuKeydown}
	style:left="{position.left}px"
	style:top="{position.top}px"
	bind:this={menuElement}
>
	<div
		id={menuId}
		class="context-menu"
		role="menu"
		tabindex="-1"
		aria-label={`Acciones para ${albumTitle}`}
	>
		<button class="menu-row unavailable" role="menuitem" tabindex="-1" type="button" disabled>
			<Icon icon={playNextIcon} aria-hidden="true" />
			<span>Play next</span>
		</button>
		<button class="menu-row unavailable" role="menuitem" tabindex="-1" type="button" disabled>
			<Icon icon={queueIcon} aria-hidden="true" />
			<span>Add to queue</span>
		</button>
		<button
			class="menu-row playlist-action"
			role="menuitem"
			tabindex="-1"
			type="button"
			aria-haspopup="menu"
			aria-expanded={isPlaylistPickerOpen}
			disabled={playlists.length === 0 || pendingPlaylistId !== null}
			onpointerenter={openPlaylistPicker}
			onfocus={() => closeTimer.cancel()}
			onclick={openPlaylistPicker}
		>
			<span class="playlist-label">Add album to a playlist</span>
			<Icon icon={rightIcon} aria-hidden="true" />
		</button>
	</div>

	{#if isPlaylistPickerOpen}
		<PlaylistPicker
			{playlists}
			ariaLabel="Add album to a playlist"
			anchorPosition={position}
			{isIllustrative}
			{pendingPlaylistId}
			pickerTop={playlistPickerTop}
			placement={submenuSide}
			bind:pickerElement={playlistPickerElement}
			onPointerEnter={() => closeTimer.cancel()}
			onPointerLeave={schedulePlaylistPickerClose}
			onSelect={onAddToPlaylist}
		/>
	{/if}
</div>

<style>
	.menu-positioner {
		--musify-album-context-menu-width: 240px;
		--musify-album-context-menu-padding: 6px;
		position: fixed;
		z-index: var(--musify-z-index-dropdown);
	}
	.context-menu {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		width: var(--musify-album-context-menu-width);
		gap: var(--musify-spacing-none);
		padding: var(--musify-album-context-menu-padding);
		border: 0;
		border-radius: var(--musify-radius-large);
		background: var(--musify-color-bg-dropdown);
	}
	.menu-row {
		--musify-album-context-menu-row-height: 36px;
		--musify-album-context-menu-icon-size: 18px;
		box-sizing: border-box;
		display: flex;
		flex: 0 0 var(--musify-album-context-menu-row-height);
		align-items: center;
		gap: var(--musify-spacing-small);
		width: 100%;
		padding: var(--musify-spacing-compact) var(--musify-spacing-extra-small);
		border: 0;
		border-radius: var(--musify-radius-small);
		background: transparent;
		color: var(--musify-color-text-secondary);
		font-family: inherit;
		font-size: var(--musify-font-size-extra-small);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-medium);
		letter-spacing: var(--musify-letter-spacing-normal);
		text-align: left;
	}
	.menu-row:disabled {
		cursor: not-allowed;
	}
	.menu-row.unavailable {
		opacity: 0.48;
	}
	.playlist-action {
		cursor: pointer;
	}
	.playlist-action:hover:not(:disabled),
	.playlist-action:focus-visible:not(:disabled),
	.playlist-action[aria-expanded='true'] {
		background: var(--musify-color-bg-hover);
		outline: none;
	}
	.menu-row :global(svg) {
		display: block;
		flex-shrink: 0;
	}
	.menu-row.unavailable :global(svg) {
		width: var(--musify-album-context-menu-icon-size);
		height: var(--musify-album-context-menu-icon-size);
	}
	.playlist-action :global(svg) {
		--musify-album-context-submenu-icon-size: 16px;
		flex: 0 0 var(--musify-album-context-submenu-icon-size);
		width: var(--musify-album-context-submenu-icon-size);
		height: var(--musify-album-context-submenu-icon-size);
		margin-left: auto;
		color: var(--musify-color-icon-secondary);
	}
	.playlist-label {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
</style>
