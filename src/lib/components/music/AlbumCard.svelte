<script lang="ts">
	import { menuTransition } from '#lib/utils/menu-transition.ts';
	import { onDestroy, tick } from 'svelte';
	import Icon from '@iconify/svelte';
	import rightIcon from '@iconify-icons/ant-design/right-outlined';
	import playNextIcon from '@iconify-icons/material-symbols/format-list-bulleted-add';
	import queueIcon from '@iconify-icons/material-symbols/playlist-add';

	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import EmptyCover from '#lib/components/ui/EmptyCover.svelte';
	import PlaylistPicker from '#lib/components/music/PlaylistPicker.svelte';
	import { navigateMenuItems } from '#lib/utils/menu-navigation.ts';
	import type { AlbumCard as Album } from '#lib/data/albums';
	import type { Playlist } from '#lib/data/playlists';

	type Props = {
		album: Album;
		playlists: readonly Playlist[];
		isIllustrative: boolean;
		enableContextMenu: boolean;
		mobile?: boolean;
	};
	type MenuPosition = { left: number; top: number; submenuSide: 'left' | 'right' };

	let { album, playlists, isIllustrative, enableContextMenu, mobile = false }: Props = $props();
	const menuId = $props.id();
	let menuPosition = $state<MenuPosition | null>(null);
	let isPlaylistPickerOpen = $state(false);
	let playlistPickerCloseTimer: ReturnType<typeof setTimeout> | null = null;
	let playlistPickerTop = $state(0);
	let pendingPlaylistId = $state<string | null>(null);
	let liveMessage = $state('');
	let menuElement: HTMLDivElement | undefined = $state();
	let playlistPickerElement: HTMLDivElement | undefined = $state();
	let cardElement: HTMLElement | undefined = $state();

	onDestroy(clearPlaylistPickerCloseTimer);

	$effect(() => {
		if (!menuPosition) {
			return;
		}

		function handleDocumentPointerDown(event: PointerEvent) {
			if (event.target instanceof Node && !menuElement?.contains(event.target)) {
				closeMenu();
			}
		}

		function handleDocumentKeydown(event: KeyboardEvent) {
			if (event.key === 'Escape' && !event.defaultPrevented) {
				closeMenu(true);
			}
		}

		function closeWhenFocusLeaves(event: FocusEvent) {
			if (event.target instanceof Node && !menuElement?.contains(event.target)) {
				closeMenu();
			}
		}

		function closeWhenViewportChanges() {
			closeMenu();
		}

		document.addEventListener('pointerdown', handleDocumentPointerDown);
		document.addEventListener('keydown', handleDocumentKeydown);
		document.addEventListener('focusin', closeWhenFocusLeaves);
		window.addEventListener('resize', closeWhenViewportChanges);

		return () => {
			document.removeEventListener('pointerdown', handleDocumentPointerDown);
			document.removeEventListener('keydown', handleDocumentKeydown);
			document.removeEventListener('focusin', closeWhenFocusLeaves);
			window.removeEventListener('resize', closeWhenViewportChanges);
		};
	});

	function updateMenuPosition() {
		const menuBounds = menuElement?.getBoundingClientRect();
		if (!menuElement || !menuBounds) {
			return;
		}

		const menuStyles = getComputedStyle(menuElement);
		const menuGap = Number.parseFloat(menuStyles.getPropertyValue('--musify-context-menu-gap'));
		const viewportGutter = Number.parseFloat(
			menuStyles.getPropertyValue('--musify-menu-viewport-gutter')
		);
		const pickerBounds = isPlaylistPickerOpen
			? playlistPickerElement?.getBoundingClientRect()
			: undefined;
		let submenuSide: MenuPosition['submenuSide'] = 'right';
		let left = Math.max(
			viewportGutter,
			Math.min(menuBounds.left, window.innerWidth - menuBounds.width - viewportGutter)
		);
		let top = Math.max(
			viewportGutter,
			Math.min(menuBounds.top, window.innerHeight - menuBounds.height - viewportGutter)
		);

		if (pickerBounds) {
			const rightSpace = window.innerWidth - viewportGutter - menuBounds.right;
			const leftSpace = menuBounds.left - viewportGutter;
			const requiredPickerSpace = menuGap + pickerBounds.width;
			submenuSide = rightSpace >= requiredPickerSpace || rightSpace >= leftSpace ? 'right' : 'left';

			if (submenuSide === 'right') {
				const maximumLeft =
					window.innerWidth - viewportGutter - menuBounds.width - requiredPickerSpace;
				left =
					maximumLeft >= viewportGutter
						? Math.max(viewportGutter, Math.min(menuBounds.left, maximumLeft))
						: Math.max(
								viewportGutter,
								Math.min(menuBounds.left, window.innerWidth - menuBounds.width - viewportGutter)
							);
			} else {
				const minimumLeft = viewportGutter + requiredPickerSpace;
				const maximumLeft = window.innerWidth - viewportGutter - menuBounds.width;
				left =
					minimumLeft <= maximumLeft
						? Math.max(minimumLeft, Math.min(menuBounds.left, maximumLeft))
						: Math.max(viewportGutter, Math.min(menuBounds.left, maximumLeft));
			}

			const pickerTopOffset = pickerBounds.top - menuBounds.top;
			const contentTopOffset = Math.min(0, pickerTopOffset);
			const contentBottomOffset = Math.max(
				menuBounds.height,
				pickerTopOffset + pickerBounds.height
			);
			const minimumTop = viewportGutter - contentTopOffset;
			const maximumTop = window.innerHeight - viewportGutter - contentBottomOffset;
			top = Math.max(minimumTop, Math.min(menuBounds.top, maximumTop));
		}

		menuPosition = { left, top, submenuSide };
	}

	async function openMenu(clientX: number, clientY: number, focusMenuItem = false) {
		clearPlaylistPickerCloseTimer();
		menuPosition = { left: clientX, top: clientY, submenuSide: 'right' };
		isPlaylistPickerOpen = false;
		await tick();
		updateMenuPosition();

		if (focusMenuItem) {
			const firstMenuItem = menuElement?.querySelector<HTMLButtonElement>(
				'[role="menuitem"]:not(:disabled):not([aria-disabled="true"])'
			);
			const menu = menuElement?.querySelector<HTMLElement>('[role="menu"]');
			(firstMenuItem ?? menu)?.focus();
		}
	}

	function handleContextMenu(event: MouseEvent) {
		event.preventDefault();
		void openMenu(event.clientX, event.clientY, true);
	}

	function handleCardKeydown(event: KeyboardEvent) {
		if (event.key !== 'ContextMenu' && !(event.shiftKey && event.key === 'F10')) {
			return;
		}

		event.preventDefault();
		openMenuAtCard();
	}

	function openMenuAtCard() {
		const cardBounds = cardElement?.getBoundingClientRect();
		if (cardBounds) {
			void openMenu(cardBounds.left + cardBounds.width / 2, cardBounds.top + 32, true);
		}
	}

	function handleCardClick(event: MouseEvent) {
		if (!enableContextMenu) {
			return;
		}

		if (event.detail === 0) {
			openMenuAtCard();
			return;
		}

		void openMenu(event.clientX, event.clientY, true);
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
				closeMenu(true);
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

	function closeMenu(returnFocus = false) {
		clearPlaylistPickerCloseTimer();
		menuPosition = null;
		isPlaylistPickerOpen = false;
		if (returnFocus) {
			cardElement?.focus();
		}
	}

	function clearPlaylistPickerCloseTimer() {
		if (playlistPickerCloseTimer !== null) {
			clearTimeout(playlistPickerCloseTimer);
			playlistPickerCloseTimer = null;
		}
	}

	function closePlaylistPicker() {
		clearPlaylistPickerCloseTimer();
		isPlaylistPickerOpen = false;
	}

	function schedulePlaylistPickerClose() {
		clearPlaylistPickerCloseTimer();
		if (!isPlaylistPickerOpen) return;

		playlistPickerCloseTimer = setTimeout(() => {
			isPlaylistPickerOpen = false;
			playlistPickerCloseTimer = null;
		}, 120);
	}

	async function openPlaylistPicker() {
		clearPlaylistPickerCloseTimer();
		if (playlists.length && pendingPlaylistId === null) {
			const playlistTrigger = menuElement?.querySelector<HTMLElement>('.playlist-action');
			playlistPickerTop = playlistTrigger?.offsetTop ?? 0;
			isPlaylistPickerOpen = true;
			await tick();
			updateMenuPosition();
		}
	}

	async function addAlbumToPlaylist(playlistId: string) {
		if (isIllustrative || pendingPlaylistId !== null) {
			return;
		}

		pendingPlaylistId = playlistId;
		liveMessage = '';

		try {
			const response = await fetch(
				`/api/playlists/${encodeURIComponent(playlistId)}/albums/${encodeURIComponent(album.id)}`,
				{ method: 'POST', cache: 'no-store' }
			);

			if (!response.ok) {
				throw new Error('The album could not be added to the playlist.');
			}

			liveMessage = `Se añadió «${album.title}» a «${playlists.find((playlist) => playlist.id === playlistId)?.name ?? 'la playlist'}».`;
			closeMenu(true);
		} catch {
			liveMessage = 'No se pudo añadir el álbum a la playlist. Inténtalo de nuevo.';
		} finally {
			pendingPlaylistId = null;
		}
	}
</script>

{#snippet albumCardContent()}
	<span class="cover" aria-hidden="true">
		{#if album.coverSrc}
			<CoverImage src={album.coverSrc} type="album" />
		{:else}
			<EmptyCover type="album" />
		{/if}
	</span>
	<span class="details">
		<span class="title">{album.title}</span>
		<span class="artist">{album.artist}</span>
	</span>
{/snippet}

{#if mobile}
	<article
		class="mobile-card"
		aria-label={`${album.title}, ${album.trackCount} ${album.trackCount === 1 ? 'song' : 'songs'}`}
	>
		<span class="mobile-cover" aria-hidden="true">
			{#if album.coverSrc}<CoverImage src={album.coverSrc} type="album" />{:else}<EmptyCover
					type="album"
				/>{/if}
		</span>
		<span class="mobile-details">
			<span class="mobile-title">{album.title}</span>
			<span class="mobile-count"
				>{album.trackCount} {album.trackCount === 1 ? 'song' : 'songs'}</span
			>
		</span>
	</article>
{:else if enableContextMenu}
	<button
		class="card"
		class:context-enabled={enableContextMenu}
		type="button"
		aria-label={`Acciones para el álbum ${album.title}`}
		aria-haspopup="menu"
		aria-expanded={Boolean(menuPosition)}
		aria-controls={menuPosition ? menuId : undefined}
		oncontextmenu={handleContextMenu}
		onkeydown={handleCardKeydown}
		onclick={handleCardClick}
		bind:this={cardElement}
	>
		{@render albumCardContent()}
	</button>
{:else}
	<article class="card">
		{@render albumCardContent()}
	</article>
{/if}

{#if menuPosition}
	<div
		class="menu-positioner music-context-menu-positioner"
		in:menuTransition|global={{ offsetY: 0 }}
		out:menuTransition|global={{ offsetY: 0 }}
		role="presentation"
		onpointerenter={clearPlaylistPickerCloseTimer}
		onpointerleave={schedulePlaylistPickerClose}
		onkeydown={handleMenuKeydown}
		style:left="{menuPosition.left}px"
		style:top="{menuPosition.top}px"
		bind:this={menuElement}
	>
		<div
			id={menuId}
			class="context-menu"
			role="menu"
			tabindex="-1"
			aria-label={`Acciones para ${album.title}`}
		>
			<button class="menu-row unavailable" role="menuitem" tabindex="-1" type="button" disabled>
				<Icon icon={playNextIcon} width="18" height="18" aria-hidden="true" />
				<span>Reproducir a continuación</span>
			</button>
			<button class="menu-row unavailable" role="menuitem" tabindex="-1" type="button" disabled>
				<Icon icon={queueIcon} width="18" height="18" aria-hidden="true" />
				<span>Añadir a la cola</span>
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
				onfocus={clearPlaylistPickerCloseTimer}
				onclick={openPlaylistPicker}
			>
				<span class="playlist-label">Añadir álbum a una playlist</span>
				<Icon icon={rightIcon} width="16" height="16" aria-hidden="true" />
			</button>
		</div>

		{#if isPlaylistPickerOpen}
			<PlaylistPicker
				{playlists}
				ariaLabel="Añadir álbum a una playlist"
				anchorPosition={menuPosition}
				{isIllustrative}
				{pendingPlaylistId}
				pickerTop={playlistPickerTop}
				placement={menuPosition.submenuSide}
				bind:pickerElement={playlistPickerElement}
				onPointerEnter={clearPlaylistPickerCloseTimer}
				onPointerLeave={schedulePlaylistPickerClose}
				onSelect={addAlbumToPlaylist}
			/>
		{/if}
	</div>
{/if}

<span class="musify-visually-hidden" aria-live="polite">{liveMessage}</span>

<style>
	.card {
		box-sizing: border-box;
		display: flex;
		flex: 0 0 205px;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
		min-height: 282px;
		padding: var(--musify-spacing-compact);
		padding-bottom: var(--musify-spacing-extra-large-plus);
		overflow: hidden;
		border: 0;
		border-radius: 15px;
		background: var(--musify-card-background, var(--musify-color-bg-surface));
		color: var(--musify-color-text-primary);
		font: inherit;
		text-align: left;
	}
	.mobile-card {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-small);
		width: 100%;
		min-height: 88px;
		padding: var(--musify-spacing-small);
		border-radius: var(--musify-radius-medium);
		background: var(--musify-card-background, var(--musify-color-bg-surface));
	}
	.mobile-cover {
		display: flex;
		flex: 0 0 64px;
		align-items: center;
		justify-content: center;
		width: 64px;
		height: 64px;
		overflow: hidden;
		border-radius: var(--musify-radius-small);
		background: var(--musify-color-bg-raised);
	}
	.mobile-details {
		display: flex;
		min-width: 0;
		flex: 1;
		flex-direction: column;
		gap: var(--musify-spacing-extra-extra-small);
	}
	.mobile-title {
		overflow: hidden;
		font-size: var(--musify-font-size-heading-small);
		font-weight: 600;
		line-height: var(--musify-line-height-metric);
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.mobile-count {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
	}
	.card.context-enabled {
		cursor: context-menu;
	}
	.card.context-enabled:focus-visible {
		background: var(--musify-color-bg-hover);
	}
	@media (hover: hover) and (pointer: fine) {
		.card.context-enabled:hover {
			background: var(--musify-color-bg-hover);
		}
	}
	.card:focus-visible {
		outline: 2px solid var(--musify-color-accent-primary);
		outline-offset: 3px;
	}
	.cover {
		display: flex;
		flex-shrink: 0;
		align-items: center;
		justify-content: center;
		width: 185px;
		height: 185px;
		overflow: hidden;
		border-radius: 13px;
		background: var(--musify-color-bg-image-placeholder);
	}
	.details {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-minimal);
	}
	.title {
		overflow: hidden;
		font-size: var(--musify-font-size-navigation);
		font-weight: 500;
		line-height: var(--musify-line-height-size21);
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.artist {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-caption);
		line-height: var(--musify-line-height-medium);
	}
	.menu-positioner {
		position: fixed;
		z-index: 1000;
	}
	.context-menu {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		width: 240px;
		gap: 0;
		padding: 6px;
		border: 0;
		border-radius: var(--musify-radius-large);
		background: var(--musify-color-bg-dropdown);
	}
	.menu-row {
		box-sizing: border-box;
		display: flex;
		flex: 0 0 36px;
		align-items: center;
		gap: 12px;
		width: 100%;
		padding: 10px 8px;
		border: 0;
		border-radius: var(--musify-radius-small);
		background: transparent;
		color: var(--musify-color-text-secondary);
		font-family: inherit;
		font-size: var(--musify-font-size-extra-small);
		font-weight: 500;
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
	.playlist-action :global(svg) {
		flex: 0 0 16px;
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
