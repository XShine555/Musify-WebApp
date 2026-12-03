<script lang="ts">
	import { onDestroy, tick } from 'svelte';
	import { page } from '$app/state';
	import Icon from '@iconify/svelte';
	import rightIcon from '@iconify-icons/ant-design/right-outlined';
	import playNextIcon from '@iconify-icons/material-symbols/format-list-bulleted-add';
	import queueIcon from '@iconify-icons/material-symbols/playlist-add';

	import { menuTransition } from '#lib/utils/menu-transition.ts';
	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import EmptyCover from '#lib/components/ui/EmptyCover.svelte';
	import PlaylistPicker from '#lib/components/playlists/PlaylistPicker.svelte';
	import { navigateMenuItems } from '#lib/utils/menu-navigation.ts';
	import type { AlbumCard as Album } from '#lib/data/albums';
	import type { Playlist } from '#lib/data/playlists';
	import { resolveTheme, themeHref } from '#lib/theme/navigation';
	import { resolveHref } from '#lib/utils/resolve-href.ts';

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
	const albumHref = $derived(
		isIllustrative
			? undefined
			: resolveHref(themeHref(`/albums/${encodeURIComponent(album.id)}`, resolveTheme(page.url)))
	);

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
		if (!isPlaylistPickerOpen) {
			return;
		}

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
		{#if album.artist}<span class="artist">{album.artist}</span>{/if}
	</span>
{/snippet}

{#if mobile}
	<svelte:element
		this={albumHref ? 'a' : 'article'}
		class="mobile-card"
		href={albumHref}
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
	</svelte:element>
{:else if enableContextMenu}
	<svelte:element
		this={albumHref ? 'a' : 'button'}
		class="card context-enabled"
		class:title-only={!album.artist}
		href={albumHref}
		type={albumHref ? undefined : 'button'}
		role={albumHref ? 'link' : 'button'}
		aria-label={albumHref ? undefined : `Acciones para el álbum ${album.title}`}
		aria-haspopup="menu"
		aria-expanded={Boolean(menuPosition)}
		aria-controls={menuPosition ? menuId : undefined}
		oncontextmenu={handleContextMenu}
		onkeydown={handleCardKeydown}
		onclick={albumHref ? undefined : handleCardClick}
		bind:this={cardElement}
	>
		{@render albumCardContent()}
	</svelte:element>
{:else}
	<svelte:element
		this={albumHref ? 'a' : 'article'}
		class="card"
		class:title-only={!album.artist}
		href={albumHref}
	>
		{@render albumCardContent()}
	</svelte:element>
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
				<Icon icon={playNextIcon} aria-hidden="true" />
				<span>Reproducir a continuación</span>
			</button>
			<button class="menu-row unavailable" role="menuitem" tabindex="-1" type="button" disabled>
				<Icon icon={queueIcon} aria-hidden="true" />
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
				<Icon icon={rightIcon} aria-hidden="true" />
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
		--musify-album-card-flex-basis-default: 205px;
		--musify-album-card-width-default: auto;
		--musify-album-card-height-default: auto;
		--musify-album-card-min-width-default: auto;
		--musify-album-card-min-height-default: 282px;
		--musify-album-card-padding-default: var(--musify-spacing-compact);
		--musify-album-card-padding-bottom-default: var(--musify-spacing-extra-large-plus);
		--musify-album-card-radius-default: 15px;
		--musify-album-card-cover-width-default: 185px;
		--musify-album-card-cover-height-default: 185px;
		--musify-album-card-cover-aspect-ratio-default: auto;
		--musify-album-card-cover-radius-default: 13px;
		--musify-album-card-gap-default: var(--musify-spacing-extra-small);
		--musify-album-card-focus-ring-offset: 3px;
		box-sizing: border-box;
		display: flex;
		flex: 0 0 var(--musify-gallery-card-flex-basis, var(--musify-album-card-flex-basis-default));
		flex-direction: var(--musify-gallery-card-flex-direction, column);
		align-items: var(--musify-gallery-card-align-items, stretch);
		gap: var(--musify-gallery-card-gap, var(--musify-album-card-gap-default));
		width: var(--musify-gallery-card-width, var(--musify-album-card-width-default));
		height: var(--musify-gallery-card-height, var(--musify-album-card-height-default));
		min-width: var(--musify-gallery-card-min-width, var(--musify-album-card-min-width-default));
		min-height: var(--musify-gallery-card-min-height, var(--musify-album-card-min-height-default));
		padding: var(--musify-gallery-card-padding, var(--musify-album-card-padding-default));
		padding-bottom: var(
			--musify-gallery-card-padding-bottom,
			var(--musify-album-card-padding-bottom-default)
		);
		overflow: hidden;
		border: 0;
		border-radius: var(--musify-gallery-card-radius, var(--musify-album-card-radius-default));
		background: var(--musify-card-background, var(--musify-color-bg-surface));
		color: var(--musify-color-text-primary);
		font: inherit;
		text-align: left;
		text-decoration: none;
	}
	/* Without a subtitle the card ends right after the title. */
	.card.title-only {
		--musify-album-card-min-height-default: auto;
		--musify-album-card-padding-bottom-default: var(--musify-spacing-compact);
	}
	.mobile-card {
		--musify-album-mobile-card-min-height: 88px;
		--musify-album-mobile-cover-size: 64px;
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-small);
		width: 100%;
		min-height: var(--musify-album-mobile-card-min-height);
		padding: var(--musify-spacing-small);
		border-radius: var(--musify-radius-medium);
		background: var(--musify-card-background, var(--musify-color-bg-surface));
		color: var(--musify-color-text-primary);
		text-decoration: none;
	}
	.mobile-cover {
		display: flex;
		flex: 0 0 var(--musify-album-mobile-cover-size);
		align-items: center;
		justify-content: center;
		width: var(--musify-album-mobile-cover-size);
		height: var(--musify-album-mobile-cover-size);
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
		font-weight: var(--musify-font-weight-semi-bold);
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
		cursor: pointer;
	}
	.card[href]:focus-visible,
	.card.context-enabled:focus-visible {
		background: var(--musify-color-bg-hover);
	}
	@media (hover: hover) and (pointer: fine) {
		.card[href]:hover,
		.card.context-enabled:hover {
			background: var(--musify-color-bg-hover);
		}
	}
	.card:focus-visible,
	.mobile-card:focus-visible {
		outline: var(--musify-focus-ring-width) solid var(--musify-color-accent-primary);
		outline-offset: var(--musify-album-card-focus-ring-offset);
	}
	.cover {
		display: flex;
		flex: 0 0 auto;
		align-items: center;
		justify-content: center;
		width: var(--musify-gallery-card-cover-width, var(--musify-album-card-cover-width-default));
		height: var(--musify-gallery-card-cover-height, var(--musify-album-card-cover-height-default));
		aspect-ratio: var(
			--musify-gallery-card-cover-aspect-ratio,
			var(--musify-album-card-cover-aspect-ratio-default)
		);
		overflow: hidden;
		border-radius: var(
			--musify-gallery-card-cover-radius,
			var(--musify-album-card-cover-radius-default)
		);
		background: var(--musify-color-bg-image-placeholder);
	}
	.details {
		display: flex;
		flex: var(--musify-gallery-card-details-flex, 0 1 auto);
		flex-direction: column;
		min-width: var(--musify-gallery-card-details-min-width, auto);
		gap: var(--musify-spacing-minimal);
	}
	.title {
		overflow: var(--musify-gallery-card-copy-overflow, hidden);
		font-size: var(--musify-font-size-navigation);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-size21);
		text-overflow: var(--musify-gallery-card-copy-text-overflow, ellipsis);
		white-space: var(--musify-gallery-card-copy-white-space, nowrap);
	}
	.artist {
		overflow: var(--musify-gallery-card-copy-overflow, visible);
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-caption);
		line-height: var(--musify-line-height-medium);
		text-overflow: var(--musify-gallery-card-copy-text-overflow, clip);
		white-space: var(--musify-gallery-card-copy-white-space, normal);
	}
	.menu-positioner {
		--musify-album-context-menu-width: 240px;
		--musify-album-context-menu-padding: 6px;
		position: fixed;
		z-index: 1000;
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
