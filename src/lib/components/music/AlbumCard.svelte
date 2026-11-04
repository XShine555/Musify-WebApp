<script lang="ts">
	import { tick } from 'svelte';
	import Icon from '@iconify/svelte';
	import rightIcon from '@iconify-icons/ant-design/right-outlined';

	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import EmptyCover from '#lib/components/ui/EmptyCover.svelte';
	import PlaylistPicker from '#lib/components/music/PlaylistPicker.svelte';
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

	const MENU_WIDTH = 240;
	const MENU_HEIGHT = 122;
	const PICKER_WIDTH = 240;
	const PICKER_HEIGHT = 192;
	const PICKER_TOP = 79;
	const MENU_GAP = 8;
	const VIEWPORT_GUTTER = 8;

	let { album, playlists, isIllustrative, enableContextMenu, mobile = false }: Props = $props();
	let menuPosition = $state<MenuPosition | null>(null);
	let isPlaylistPickerOpen = $state(false);
	let playlistPickerCloseTimer: ReturnType<typeof setTimeout> | null = null;
	let pendingPlaylistId = $state<string | null>(null);
	let liveMessage = $state('');
	let menuElement: HTMLDivElement | undefined = $state();
	let cardElement: HTMLElement | undefined = $state();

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
			if (event.key === 'Escape') {
				event.preventDefault();
				closeMenu(true);
			}
		}

		function closeWhenViewportChanges() {
			closeMenu();
		}

		document.addEventListener('pointerdown', handleDocumentPointerDown);
		document.addEventListener('keydown', handleDocumentKeydown);
		window.addEventListener('resize', closeWhenViewportChanges);

		return () => {
			document.removeEventListener('pointerdown', handleDocumentPointerDown);
			document.removeEventListener('keydown', handleDocumentKeydown);
			window.removeEventListener('resize', closeWhenViewportChanges);
		};
	});

	function calculateMenuPosition(clientX: number, clientY: number): MenuPosition {
		const canOpenToRight =
			clientX + MENU_WIDTH + MENU_GAP + PICKER_WIDTH <= window.innerWidth - VIEWPORT_GUTTER;
		const submenuSide = canOpenToRight ? 'right' : 'left';
		const pickerRows = Math.min(playlists.length, 4);
		const pickerHeight = pickerRows * 42 + Math.max(0, pickerRows - 1) * 2 + 18;
		const menuHeight = Math.max(MENU_HEIGHT, Math.min(PICKER_HEIGHT, pickerHeight) + PICKER_TOP);
		const maximumLeft =
			window.innerWidth - MENU_WIDTH - PICKER_WIDTH - MENU_GAP - VIEWPORT_GUTTER * 2;
		const left = canOpenToRight
			? Math.max(VIEWPORT_GUTTER, Math.min(clientX, maximumLeft))
			: Math.max(VIEWPORT_GUTTER + PICKER_WIDTH + MENU_GAP, clientX - MENU_WIDTH);
		const top = Math.max(
			VIEWPORT_GUTTER,
			Math.min(clientY, window.innerHeight - menuHeight - VIEWPORT_GUTTER)
		);

		return { left, top, submenuSide };
	}

	async function openMenu(clientX: number, clientY: number, focusMenuItem = false) {
		clearPlaylistPickerCloseTimer();
		menuPosition = calculateMenuPosition(clientX, clientY);
		isPlaylistPickerOpen = false;
		if (focusMenuItem) {
			await tick();
			menuElement?.querySelector<HTMLButtonElement>('[role="menuitem"]:not(:disabled)')?.focus();
		}
	}

	function handleContextMenu(event: MouseEvent) {
		event.preventDefault();
		void openMenu(event.clientX, event.clientY);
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
		if (enableContextMenu) {
			void openMenu(event.clientX, event.clientY);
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

	function openPlaylistPicker() {
		clearPlaylistPickerCloseTimer();
		if (playlists.length && pendingPlaylistId === null) {
			isPlaylistPickerOpen = true;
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
		class="menu-positioner"
		class:submenu-left={menuPosition.submenuSide === 'left'}
		role="presentation"
		onpointerenter={clearPlaylistPickerCloseTimer}
		onpointerleave={schedulePlaylistPickerClose}
		style:left="{menuPosition.left}px"
		style:top="{menuPosition.top}px"
		bind:this={menuElement}
	>
		<div class="context-menu" role="menu" tabindex="-1" aria-label={`Acciones para ${album.title}`}>
			<button class="menu-row unavailable" role="menuitem" type="button" disabled>
				<svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none">
					<path
						d="M2.25 9h6M2.25 4.5H12M2.25 13.5H12M13.5 6.75v4.5M11.25 9h4.5"
						stroke="currentColor"
						stroke-width="1.5"
						stroke-linecap="round"
					/>
				</svg>
				<span>Reproducir a continuación</span>
			</button>
			<button class="menu-row unavailable" role="menuitem" type="button" disabled>
				<svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none">
					<path
						d="M2.25 9h9.75M2.25 4.5H12M2.25 13.5H7.5M10.5 4.5v9m0-1.5 1.5 3"
						stroke="currentColor"
						stroke-width="1.5"
						stroke-linecap="round"
						stroke-linejoin="round"
					/>
				</svg>
				<span>Añadir a la cola</span>
			</button>
			<button
				class="menu-row playlist-action"
				role="menuitem"
				type="button"
				aria-haspopup="menu"
				aria-expanded={isPlaylistPickerOpen}
				disabled={playlists.length === 0 || pendingPlaylistId !== null}
				onpointerenter={openPlaylistPicker}
				onfocus={openPlaylistPicker}
				onclick={openPlaylistPicker}
			>
				<span class="playlist-label">Añadir álbum a una playlist</span>
				<Icon icon={rightIcon} width="16" height="16" aria-hidden="true" />
			</button>
		</div>

		{#if isPlaylistPickerOpen}
			<PlaylistPicker
				{playlists}
				{isIllustrative}
				{pendingPlaylistId}
				onPointerEnter={clearPlaylistPickerCloseTimer}
				onPointerLeave={schedulePlaylistPickerClose}
				onSelect={addAlbumToPlaylist}
			/>
		{/if}
	</div>
{/if}

<span class="visually-hidden" aria-live="polite">{liveMessage}</span>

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
		background: var(--musify-color-bg-surface);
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
		background: var(--musify-color-bg-surface);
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
		width: 240px;
	}
	.menu-positioner.submenu-left :global(.picker) {
		left: auto;
		right: calc(100% + 8px);
	}
	.context-menu {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		width: 240px;
		height: 122px;
		gap: 0;
		padding: 6px;
		border: 1px solid var(--musify-color-border-subtle);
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
	.visually-hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
		white-space: nowrap;
		clip-path: inset(50%);
	}
</style>
