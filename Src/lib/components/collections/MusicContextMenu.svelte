<script lang="ts">
	import { onDestroy, tick } from 'svelte';
	import Icon from '@iconify/svelte';
	import playIcon from '@iconify-icons/ant-design/caret-right-outlined';
	import deleteIcon from '@iconify-icons/ant-design/delete-outlined';
	import rightIcon from '@iconify-icons/ant-design/right-outlined';
	import shareIcon from '@iconify-icons/ant-design/share-alt-outlined';
	import playNextIcon from '@iconify-icons/material-symbols/format-list-bulleted-add';
	import addToPlaylistIcon from '@iconify-icons/material-symbols/playlist-add';
	import queueIcon from '@iconify-icons/material-symbols/playlist-play';
	import heartIcon from '@iconify-icons/material-symbols/favorite-outline-rounded';

	import PlaylistPicker from '#lib/components/playlists/PlaylistPicker.svelte';
	import { menuTransition } from '#lib/utils/menu-transition.ts';
	import { navigateMenuItems } from '#lib/utils/menu-navigation.ts';

	import type { PlaylistSummary } from '#lib/data/playlists';
	import type { PlaybackSession } from '#lib/player/session.svelte.ts';
	import type { PlaylistMutationCoordinator } from '#lib/playlists/mutations.svelte.ts';
	import type { CatalogTrack, MusicCollection } from '#lib/types/music';

	import type { MusicContextMenuAction, MusicContextMenuItem } from '#lib/types/music-interaction';

	type MixWithTracks = MusicCollection & { tracks: readonly CatalogTrack[] };
	type Props = {
		playlists: readonly PlaylistSummary[];
		mixes: readonly MixWithTracks[];
		playback: PlaybackSession;
		playlistMutations: PlaylistMutationCoordinator;
		theme: 'dark' | 'light';
		isIllustrative: boolean;
		isFavorites: boolean;
		pendingPlaylistId: string | null;
		pendingTrackId: string | null;
		message?: string;
		onAction: (item: MusicContextMenuItem, action: MusicContextMenuAction) => void;
		onAddTrack: (playlistId: string, track: CatalogTrack) => void;
		onDeletePlaylist: (playlist: { id: string; name: string }) => void;
		onRemoveTrack: (playlistId: string, track: CatalogTrack) => void;
	};
	let {
		playlists,
		mixes,
		playback,
		playlistMutations,
		theme,
		isIllustrative,
		isFavorites,
		pendingPlaylistId,
		pendingTrackId,
		message = $bindable(''),
		onAction,
		onAddTrack,
		onDeletePlaylist,
		onRemoveTrack
	}: Props = $props();

	let contextMenuPosition = $state<{ left: number; top: number } | null>(null);
	let contextMenuAnchor = $state<{ x: number; y: number } | null>(null);
	let contextMenuItem = $state<MusicContextMenuItem | null>(null);
	let contextMenuSubmenuSide = $state<'left' | 'right'>('right');
	let menuElement = $state<HTMLDivElement>();
	let playlistPickerElement = $state<HTMLDivElement>();
	let menuTrigger = $state<HTMLElement | null>(null);
	let isPlaylistPickerOpen = $state(false);
	let isPositioning = $state(false);
	let playlistPickerTop = $state(0);
	let pickerCloseTimer: ReturnType<typeof setTimeout> | null = null;
	const isContextTrackLiked = $derived.by(() => {
		return (
			contextMenuItem?.kind === 'track' &&
			playback.librarySnapshot?.likedTrackIds?.includes(contextMenuItem.track.id) === true
		);
	});

	onDestroy(clearPickerCloseTimer);

	async function handleContextMenu(event: MouseEvent) {
		if (!(event.target instanceof Element)) {
			return;
		}

		const target = event.target.closest<HTMLElement>('[data-context-menu-kind]');
		if (!target) {
			return;
		}

		const targetRectangle = target.getBoundingClientRect();
		const anchorX = event.clientX || targetRectangle.left;
		const anchorY = event.clientY || targetRectangle.bottom;
		const focusableSelector =
			'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])';
		menuTrigger =
			event.target.closest<HTMLElement>(focusableSelector) ??
			target.querySelector<HTMLElement>(focusableSelector) ??
			(target.tabIndex >= 0 ? target : null);

		const kind = target.dataset.contextMenuKind;
		if (kind === 'track') {
			const { trackId, trackTitle, trackArtist, trackDuration, trackCover, playbackAvailable } =
				target.dataset;
			if (!trackId || !trackTitle || !trackArtist || !trackDuration) {
				return;
			}

			const durationSeconds = Number(trackDuration);
			if (!Number.isFinite(durationSeconds) || durationSeconds < 0) {
				return;
			}

			contextMenuItem = {
				kind: 'track',
				track: {
					id: trackId,
					title: trackTitle,
					artist: trackArtist,
					durationSeconds,
					coverSrc: trackCover || undefined,
					playbackAvailable: playbackAvailable !== 'false'
				},
				playlistId: target.dataset.playlistId || undefined,
				queueEntryId: target.dataset.queueEntryId || undefined,
				canRemoveFromPlaylist: target.dataset.playlistRemovable === 'true'
			};
		} else if (kind === 'playlist') {
			const { playlistId, playlistName, playlistTrackCount } = target.dataset;
			if (!playlistId || !playlistName) {
				return;
			}

			const ownedPlaylist = playlists.find((playlist) => playlist.id === playlistId);
			const parsedTrackCount = Number(playlistTrackCount ?? ownedPlaylist?.trackCount);
			contextMenuItem = {
				kind: 'playlist',
				id: playlistId,
				name: playlistName,
				trackCount:
					Number.isSafeInteger(parsedTrackCount) && parsedTrackCount >= 0 ? parsedTrackCount : null,
				isOwned: Boolean(ownedPlaylist)
			};
		} else if (kind === 'mix') {
			const { mixId, mixTitle } = target.dataset;
			if (!mixId || !mixTitle) {
				return;
			}

			const mix = mixes.find((item) => item.id === mixId);
			contextMenuItem = {
				kind: 'mix',
				id: mixId,
				name: mixTitle,
				tracks: mix?.tracks ?? []
			};
		} else {
			return;
		}

		event.preventDefault();
		isPlaylistPickerOpen = false;
		contextMenuAnchor = { x: anchorX, y: anchorY };
		contextMenuPosition = { left: anchorX, top: anchorY };
		isPositioning = true;
		await tick();
		updateContextMenuPosition();
		isPositioning = false;
		await tick();

		const firstMenuItem = menuElement?.querySelector<HTMLButtonElement>(
			'[role="menuitem"]:not(:disabled)'
		);
		(firstMenuItem ?? menuElement)?.focus();
	}

	function updateContextMenuPosition() {
		const menuBounds = menuElement?.getBoundingClientRect();
		const anchor = contextMenuAnchor;
		if (!menuElement || !menuBounds || !anchor) {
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
		const desiredLeft = anchor.x + menuGap;
		let left = Math.max(
			viewportGutter,
			Math.min(desiredLeft, window.innerWidth - menuBounds.width - viewportGutter)
		);
		const desiredTop = anchor.y + menuGap;
		let top = Math.max(
			viewportGutter,
			Math.min(desiredTop, window.innerHeight - menuBounds.height - viewportGutter)
		);

		if (pickerBounds) {
			const leftSpace = menuBounds.left - viewportGutter;
			const rightSpace = window.innerWidth - viewportGutter - menuBounds.right;
			const requiredPickerSpace = menuGap + pickerBounds.width;
			const hasSpaceRight = rightSpace >= requiredPickerSpace;
			const hasSpaceLeft = leftSpace >= requiredPickerSpace;
			contextMenuSubmenuSide =
				hasSpaceRight || (!hasSpaceLeft && rightSpace >= leftSpace) ? 'right' : 'left';

			if (contextMenuSubmenuSide === 'right') {
				const maximumLeft =
					window.innerWidth - viewportGutter - menuBounds.width - requiredPickerSpace;
				left =
					maximumLeft >= viewportGutter
						? Math.max(viewportGutter, Math.min(desiredLeft, maximumLeft))
						: Math.max(
								viewportGutter,
								Math.min(desiredLeft, window.innerWidth - menuBounds.width - viewportGutter)
							);
			} else {
				const desiredLeftOfAnchor = anchor.x - menuGap - menuBounds.width;
				const minimumLeft = viewportGutter + requiredPickerSpace;
				const maximumLeft = window.innerWidth - viewportGutter - menuBounds.width;
				left =
					minimumLeft <= maximumLeft
						? Math.max(minimumLeft, Math.min(desiredLeftOfAnchor, maximumLeft))
						: Math.max(viewportGutter, Math.min(desiredLeft, maximumLeft));
			}

			const pickerTopOffset = pickerBounds.top - menuBounds.top;
			const contentTopOffset = Math.min(0, pickerTopOffset);
			const contentBottomOffset = Math.max(
				menuBounds.height,
				pickerTopOffset + pickerBounds.height
			);
			const minimumTop = viewportGutter - contentTopOffset;
			const maximumTop = window.innerHeight - viewportGutter - contentBottomOffset;
			top = Math.max(minimumTop, Math.min(desiredTop, maximumTop));
		}

		contextMenuPosition = { left, top };
	}

	function closeContextMenu(restoreFocus = false) {
		clearPickerCloseTimer();
		contextMenuPosition = null;
		contextMenuAnchor = null;
		contextMenuItem = null;
		isPlaylistPickerOpen = false;
		isPositioning = false;
		const trigger = menuTrigger;
		menuTrigger = null;
		if (restoreFocus && trigger?.isConnected) {
			trigger.focus();
		}
	}

	function clearPickerCloseTimer() {
		if (pickerCloseTimer !== null) {
			clearTimeout(pickerCloseTimer);
			pickerCloseTimer = null;
		}
	}

	function closePlaylistPicker() {
		clearPickerCloseTimer();
		isPlaylistPickerOpen = false;
	}

	function schedulePlaylistPickerClose() {
		clearPickerCloseTimer();
		if (!isPlaylistPickerOpen) {
			return;
		}

		pickerCloseTimer = setTimeout(() => {
			isPlaylistPickerOpen = false;
			pickerCloseTimer = null;
		}, 120);
	}

	function dispatchAction(action: MusicContextMenuAction) {
		const item = contextMenuItem;
		closeContextMenu(true);

		if (item) {
			onAction(item, action);
		}
	}

	async function openPlaylistPicker() {
		clearPickerCloseTimer();
		if (playlists.length && pendingPlaylistId === null) {
			const playlistTrigger = menuElement?.querySelector<HTMLElement>('[aria-haspopup="menu"]');
			playlistPickerTop = playlistTrigger?.offsetTop ?? 0;
			isPositioning = true;
			isPlaylistPickerOpen = true;
			await tick();
			updateContextMenuPosition();
			await tick();
			isPositioning = false;
		}
	}

	function addTrackToPlaylist(playlistId: string) {
		const item = contextMenuItem;
		if (item?.kind !== 'track' || isIllustrative || pendingPlaylistId) {
			return;
		}

		closeContextMenu(true);
		onAddTrack(playlistId, item.track);
	}

	function requestPlaylistDeletion() {
		const item = contextMenuItem;
		if (item?.kind !== 'playlist') {
			return;
		}

		closeContextMenu(true);
		onDeletePlaylist({ id: item.id, name: item.name });
	}

	function removeTrackFromPlaylist() {
		const item = contextMenuItem;
		if (
			item?.kind !== 'track' ||
			!item.playlistId ||
			!item.canRemoveFromPlaylist ||
			isIllustrative ||
			pendingTrackId === item.track.id
		) {
			return;
		}

		closeContextMenu(true);
		onRemoveTrack(item.playlistId, item.track);
	}

	async function handleMenuKeydown(event: KeyboardEvent) {
		if (!menuElement) {
			return;
		}

		if (event.key === 'Escape') {
			event.preventDefault();
			if (isPlaylistPickerOpen) {
				closePlaylistPicker();
				menuElement.querySelector<HTMLButtonElement>('[aria-haspopup="menu"]')?.focus();
			} else {
				closeContextMenu(true);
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
			await openPlaylistPicker();
			playlistPickerElement?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();
		} else if (event.key === 'ArrowLeft' && isPlaylistPickerOpen) {
			event.preventDefault();
			closePlaylistPicker();
			menuElement.querySelector<HTMLButtonElement>('[aria-haspopup="menu"]')?.focus();
		}
	}

	$effect(() => {
		if (!contextMenuPosition) {
			return;
		}

		function closeOnPointerDown(event: PointerEvent) {
			if (event.target instanceof Element && !event.target.closest('.global-context-menu')) {
				closeContextMenu();
			}
		}

		function closeWhenFocusLeaves(event: FocusEvent) {
			if (event.target instanceof Node && !menuElement?.contains(event.target)) {
				closeContextMenu();
			}
		}

		function closeOnKeydown(event: KeyboardEvent) {
			if (event.key === 'Escape' && !event.defaultPrevented) {
				closeContextMenu(true);
			}
		}

		function closeOnResize() {
			closeContextMenu();
		}

		document.addEventListener('pointerdown', closeOnPointerDown);
		document.addEventListener('focusin', closeWhenFocusLeaves);
		document.addEventListener('keydown', closeOnKeydown);
		window.addEventListener('resize', closeOnResize);

		return () => {
			document.removeEventListener('pointerdown', closeOnPointerDown);
			document.removeEventListener('focusin', closeWhenFocusLeaves);
			document.removeEventListener('keydown', closeOnKeydown);
			window.removeEventListener('resize', closeOnResize);
		};
	});
</script>

<svelte:window oncontextmenu={handleContextMenu} />

{#if contextMenuPosition && contextMenuItem}
	<div
		bind:this={menuElement}
		class="global-context-menu music-context-menu-positioner"
		in:menuTransition={{ offsetY: 0 }}
		out:menuTransition={{ offsetY: 0 }}
		tabindex="-1"
		onpointerenter={clearPickerCloseTimer}
		onpointerleave={schedulePlaylistPickerClose}
		onkeydown={handleMenuKeydown}
		data-theme={theme}
		role="menu"
		aria-label={contextMenuItem.kind === 'track'
			? `Actions for ${contextMenuItem.track.title}`
			: `Actions for ${contextMenuItem.name}`}
		style:left="{contextMenuPosition.left}px"
		style:top="{contextMenuPosition.top}px"
		style:visibility={isPositioning ? 'hidden' : 'visible'}
	>
		{#if contextMenuItem.kind === 'track'}
			<button
				class="menu-action"
				role="menuitem"
				tabindex="-1"
				type="button"
				disabled={isIllustrative || contextMenuItem.track.playbackAvailable === false}
				onpointerenter={closePlaylistPicker}
				onfocus={closePlaylistPicker}
				onclick={() => dispatchAction('play')}
			>
				<Icon class="menu-icon" icon={playIcon} aria-hidden="true" />
				<span>Play now</span>
			</button>
			<button
				class="menu-action"
				role="menuitem"
				tabindex="-1"
				type="button"
				disabled={isIllustrative || contextMenuItem.track.playbackAvailable === false}
				onpointerenter={closePlaylistPicker}
				onfocus={closePlaylistPicker}
				onclick={() => dispatchAction('play-next')}
			>
				<Icon class="menu-icon" icon={playNextIcon} aria-hidden="true" />
				<span>Play next</span>
			</button>
			<button
				class="menu-action"
				role="menuitem"
				tabindex="-1"
				type="button"
				disabled={isIllustrative || contextMenuItem.track.playbackAvailable === false}
				onpointerenter={closePlaylistPicker}
				onfocus={closePlaylistPicker}
				onclick={() => dispatchAction('queue')}
			>
				<Icon class="menu-icon" icon={queueIcon} aria-hidden="true" />
				<span
					>{contextMenuItem.kind === 'track' && contextMenuItem.queueEntryId
						? 'Move to end'
						: 'Add to queue'}</span
				>
			</button>
			<button
				class="menu-action"
				role="menuitem"
				tabindex="-1"
				type="button"
				disabled={isIllustrative || !playback.librarySnapshot?.likedTrackIds}
				onpointerenter={closePlaylistPicker}
				onfocus={closePlaylistPicker}
				onclick={() => dispatchAction('favorite')}
			>
				<Icon class="menu-icon" icon={heartIcon} aria-hidden="true" />
				<span
					>{isFavorites || isContextTrackLiked ? 'Remove from favorites' : 'Add to favorites'}</span
				>
			</button>
			<button
				class="menu-action"
				role="menuitem"
				tabindex="-1"
				aria-haspopup="menu"
				aria-expanded={isPlaylistPickerOpen}
				disabled={playlists.length === 0 || pendingPlaylistId !== null}
				onpointerenter={openPlaylistPicker}
				onfocus={clearPickerCloseTimer}
				onclick={openPlaylistPicker}
			>
				<Icon class="menu-icon" icon={addToPlaylistIcon} aria-hidden="true" />
				<span>Add to playlist</span>
				<Icon class="submenu-chevron" icon={rightIcon} aria-hidden="true" />
			</button>
			{#if contextMenuItem.queueEntryId}
				<button
					class="menu-action"
					role="menuitem"
					tabindex="-1"
					type="button"
					disabled={isIllustrative}
					onclick={() => dispatchAction('remove-from-queue')}
				>
					<Icon class="menu-icon" icon={deleteIcon} aria-hidden="true" />
					<span>Remove from queue</span>
				</button>
			{/if}
			{#if contextMenuItem.playlistId}
				<button
					class="menu-action"
					role="menuitem"
					tabindex="-1"
					type="button"
					disabled={isIllustrative ||
						!contextMenuItem.canRemoveFromPlaylist ||
						pendingTrackId === contextMenuItem.track.id ||
						playlistMutations.isLocked(
							'remove',
							contextMenuItem.playlistId,
							contextMenuItem.track.id
						)}
					onclick={removeTrackFromPlaylist}
				>
					<Icon class="menu-icon" icon={deleteIcon} aria-hidden="true" />
					<span>Remove from playlist</span>
				</button>
			{/if}
		{:else if contextMenuItem.kind === 'playlist'}
			{#if contextMenuItem.trackCount !== null && contextMenuItem.trackCount > 0}
				<button
					class="menu-action"
					role="menuitem"
					tabindex="-1"
					type="button"
					disabled={isIllustrative || playback.librarySnapshot?.pendingPlaylistId !== null}
					onclick={() => dispatchAction('play')}
				>
					<Icon class="menu-icon" icon={playIcon} aria-hidden="true" />
					<span>Play playlist</span>
				</button>
				<button
					class="menu-action"
					role="menuitem"
					tabindex="-1"
					type="button"
					disabled={isIllustrative || playback.librarySnapshot?.pendingPlaylistId !== null}
					onclick={() => dispatchAction('play-next')}
				>
					<Icon class="menu-icon" icon={playNextIcon} aria-hidden="true" />
					<span>Play next</span>
				</button>
				<button
					class="menu-action"
					role="menuitem"
					tabindex="-1"
					type="button"
					disabled={isIllustrative || playback.librarySnapshot?.pendingPlaylistId !== null}
					onclick={() => dispatchAction('queue')}
				>
					<Icon class="menu-icon" icon={queueIcon} aria-hidden="true" />
					<span>Add to queue</span>
				</button>
			{/if}
			<button
				class="menu-action"
				role="menuitem"
				tabindex="-1"
				type="button"
				onclick={() => dispatchAction('share')}
			>
				<Icon class="menu-icon" icon={shareIcon} aria-hidden="true" />
				<span>Share playlist</span>
			</button>
			{#if contextMenuItem.isOwned}
				<button
					class="menu-action"
					role="menuitem"
					tabindex="-1"
					type="button"
					disabled={isIllustrative}
					onclick={requestPlaylistDeletion}
				>
					<Icon class="menu-icon" icon={deleteIcon} aria-hidden="true" />
					<span>Delete playlist</span>
				</button>
			{/if}
		{:else}
			<button
				class="menu-action"
				role="menuitem"
				tabindex="-1"
				type="button"
				disabled={isIllustrative || contextMenuItem.tracks.length === 0}
				onpointerenter={closePlaylistPicker}
				onfocus={closePlaylistPicker}
				onclick={() => dispatchAction('play')}
			>
				<Icon class="menu-icon" icon={playIcon} aria-hidden="true" />
				<span>Play mix</span>
			</button>
			<button
				class="menu-action"
				role="menuitem"
				tabindex="-1"
				type="button"
				disabled={isIllustrative || contextMenuItem.tracks.length === 0}
				onpointerenter={closePlaylistPicker}
				onfocus={closePlaylistPicker}
				onclick={() => dispatchAction('play-next')}
			>
				<Icon class="menu-icon" icon={playNextIcon} aria-hidden="true" />
				<span>Play next</span>
			</button>
			<button
				class="menu-action"
				role="menuitem"
				tabindex="-1"
				type="button"
				disabled={isIllustrative || contextMenuItem.tracks.length === 0}
				onpointerenter={closePlaylistPicker}
				onfocus={closePlaylistPicker}
				onclick={() => dispatchAction('queue')}
			>
				<Icon class="menu-icon" icon={queueIcon} aria-hidden="true" />
				<span>Add to queue</span>
			</button>
		{/if}
		{#if contextMenuItem.kind === 'track' && isPlaylistPickerOpen}
			<PlaylistPicker
				{playlists}
				ariaLabel="Add to playlist"
				anchorPosition={contextMenuPosition}
				{isIllustrative}
				{pendingPlaylistId}
				pickerTop={playlistPickerTop}
				placement={contextMenuSubmenuSide}
				bind:pickerElement={playlistPickerElement}
				onPointerEnter={clearPickerCloseTimer}
				onPointerLeave={schedulePlaylistPickerClose}
				onSelect={addTrackToPlaylist}
			/>
		{/if}
	</div>
{/if}

<span class="musify-visually-hidden" aria-live="polite">{message}</span>

<style>
	.global-context-menu {
		--musify-context-menu-width: 240px;
		--musify-context-menu-icon-size: 18px;
		--musify-context-menu-submenu-icon-size: 14px;

		position: fixed;
		z-index: 10000;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		width: var(--musify-context-menu-width);
		padding: var(--musify-spacing-extra-small);
		font-family: var(--musify-font-family-dm-sans), sans-serif;
		border: 0;
		border-radius: var(--musify-radius-medium);
		background-color: var(--musify-color-bg-dropdown);
		box-shadow: none;
	}
	.menu-action {
		box-sizing: border-box;
		display: flex;
		flex: 0 0 var(--musify-menu-item-height);
		align-items: center;
		gap: var(--musify-spacing-small);
		width: 100%;
		padding: 0 var(--musify-spacing-small);
		border: 0;
		border-radius: var(--musify-radius-small);
		background: transparent;
		color: var(--musify-color-text-primary);
		font: inherit;
		font-size: var(--musify-font-size-small);
		font-weight: var(--musify-font-weight-regular);
		line-height: var(--musify-line-height-large);
		text-align: left;
		cursor: pointer;
	}
	.menu-action + .menu-action {
		margin-top: var(--musify-spacing-extra-small);
	}
	.menu-action:not(:disabled):hover,
	.menu-action[aria-expanded='true'] {
		background: var(--musify-color-bg-raised);
	}
	.menu-action:not(:disabled):focus-visible {
		background: var(--musify-color-bg-raised);
		outline: var(--musify-focus-ring-width) solid var(--musify-color-accent-primary);
		outline-offset: var(--musify-focus-ring-offset);
	}
	.menu-action :global(.menu-icon) {
		flex: 0 0 var(--musify-context-menu-icon-size);
		width: var(--musify-context-menu-icon-size);
		height: var(--musify-context-menu-icon-size);
		color: var(--musify-color-icon-secondary);
	}
	.menu-action[aria-haspopup='menu'] :global(.submenu-chevron) {
		flex: 0 0 var(--musify-context-menu-submenu-icon-size);
		width: var(--musify-context-menu-submenu-icon-size);
		height: var(--musify-context-menu-submenu-icon-size);
		margin-left: auto;
	}
	.menu-action:disabled {
		cursor: not-allowed;
		opacity: 0.4;
	}
</style>
