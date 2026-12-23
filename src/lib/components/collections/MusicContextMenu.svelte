<script lang="ts">
	import Icon from '@iconify/svelte';
	import playIcon from '@iconify-icons/material-symbols/play-arrow';
	import deleteIcon from '@iconify-icons/material-symbols/delete-rounded';
	import rightIcon from '@iconify-icons/material-symbols/chevron-right-rounded';
	import shareIcon from '@iconify-icons/material-symbols/share-rounded';
	import playNextIcon from '@iconify-icons/material-symbols/format-list-bulleted-add';
	import addToPlaylistIcon from '@iconify-icons/material-symbols/playlist-add';
	import queueIcon from '@iconify-icons/material-symbols/playlist-play';
	import heartIcon from '@iconify-icons/material-symbols/favorite-rounded';

	import PlaylistPicker from '#lib/components/playlists/PlaylistPicker.svelte';
	import ContextMenuSurface from '#lib/components/ui/ContextMenuSurface.svelte';
	import { CONTEXT_MENU_GAP_PX } from '#lib/utils/context-menu-position';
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

	let contextMenuAnchor = $state<{ x: number; y: number } | null>(null);
	let contextMenuItem = $state<MusicContextMenuItem | null>(null);
	let menuTrigger = $state<HTMLElement | null>(null);
	const isContextTrackLiked = $derived.by(() => {
		return (
			contextMenuItem?.kind === 'track' &&
			playback.librarySnapshot?.likedTrackIds?.includes(contextMenuItem.track.id) === true
		);
	});

	// A touch opens the menu with a long press; the browser's own long-press menu is not used.
	const LONG_PRESS_MS = 450;
	const LONG_PRESS_MOVE_TOLERANCE_PX = 10;
	let longPress: { timer: number; x: number; y: number } | null = null;
	const SUPPRESS_CLICK_AFTER_LONG_PRESS_MS = 800;
	let suppressClicksUntilMs = 0;

	function cancelLongPress() {
		if (longPress) {
			window.clearTimeout(longPress.timer);
			longPress = null;
		}
	}

	function handlePointerDown(event: PointerEvent) {
		cancelLongPress();
		suppressClicksUntilMs = 0;
		if (
			event.pointerType !== 'touch' ||
			!(event.target instanceof Element) ||
			!event.target.closest('[data-context-menu-kind]')
		) {
			return;
		}

		const { target, clientX, clientY } = event;
		longPress = {
			x: clientX,
			y: clientY,
			timer: window.setTimeout(() => {
				longPress = null;
				if (openMenu(target, clientX, clientY)) {
					suppressClicksUntilMs = performance.now() + SUPPRESS_CLICK_AFTER_LONG_PRESS_MS;
				}
			}, LONG_PRESS_MS)
		};
	}

	function handlePointerMove(event: PointerEvent) {
		if (
			longPress &&
			Math.hypot(event.clientX - longPress.x, event.clientY - longPress.y) >
				LONG_PRESS_MOVE_TOLERANCE_PX
		) {
			cancelLongPress();
		}
	}

	function handleClickCapture(event: MouseEvent) {
		if (performance.now() < suppressClicksUntilMs) {
			suppressClicksUntilMs = 0;
			event.preventDefault();
			event.stopPropagation();
		}
	}

	function handleContextMenu(event: MouseEvent) {
		if ((event as PointerEvent).pointerType === 'touch') {
			if (event.target instanceof Element && event.target.closest('[data-context-menu-kind]')) {
				event.preventDefault();
			}

			return;
		}

		if (openMenu(event.target, event.clientX, event.clientY)) {
			event.preventDefault();
		}
	}

	function openMenu(eventTarget: EventTarget | null, clientX: number, clientY: number): boolean {
		if (!(eventTarget instanceof Element)) {
			return false;
		}

		const target = eventTarget.closest<HTMLElement>('[data-context-menu-kind]');
		if (!target) {
			return false;
		}

		const targetRectangle = target.getBoundingClientRect();
		const anchorX = clientX || targetRectangle.left;
		const anchorY = clientY || targetRectangle.bottom;
		const focusableSelector =
			'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])';
		menuTrigger =
			eventTarget.closest<HTMLElement>(focusableSelector) ??
			target.querySelector<HTMLElement>(focusableSelector) ??
			(target.tabIndex >= 0 ? target : null);

		const kind = target.dataset.contextMenuKind;
		if (kind === 'track') {
			const { trackId, trackTitle, trackArtist, trackDuration, trackCover, playbackAvailable } =
				target.dataset;
			if (!trackId || !trackTitle || !trackArtist || !trackDuration) {
				return false;
			}

			const durationSeconds = Number(trackDuration);
			if (!Number.isFinite(durationSeconds) || durationSeconds < 0) {
				return false;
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
				queueSection: target.dataset.queueSection === 'Manual' ? 'Manual' : undefined,
				canRemoveFromPlaylist: target.dataset.playlistRemovable === 'true'
			};
		} else if (kind === 'playlist') {
			const { playlistId, playlistName, playlistTrackCount } = target.dataset;
			if (!playlistId || !playlistName) {
				return false;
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
				return false;
			}

			const mix = mixes.find((item) => item.id === mixId);
			contextMenuItem = {
				kind: 'mix',
				id: mixId,
				name: mixTitle,
				tracks: mix?.tracks ?? []
			};
		} else {
			return false;
		}

		contextMenuAnchor = { x: anchorX, y: anchorY };

		return true;
	}

	function closeContextMenu({ restoreFocus }: { restoreFocus: boolean }) {
		contextMenuAnchor = null;
		contextMenuItem = null;
		const trigger = menuTrigger;
		menuTrigger = null;
		if (restoreFocus && trigger?.isConnected) {
			trigger.focus();
		}
	}

	function dispatchAction(action: MusicContextMenuAction) {
		const item = contextMenuItem;
		closeContextMenu({ restoreFocus: true });

		if (item) {
			onAction(item, action);
		}
	}

	function addTrackToPlaylist(playlistId: string) {
		const item = contextMenuItem;
		if (item?.kind !== 'track' || isIllustrative || pendingPlaylistId) {
			return;
		}

		closeContextMenu({ restoreFocus: true });
		onAddTrack(playlistId, item.track);
	}

	function requestPlaylistDeletion() {
		const item = contextMenuItem;
		if (item?.kind !== 'playlist') {
			return;
		}

		closeContextMenu({ restoreFocus: true });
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

		closeContextMenu({ restoreFocus: true });
		onRemoveTrack(item.playlistId, item.track);
	}
</script>

<svelte:window
	oncontextmenu={handleContextMenu}
	onpointerdown={handlePointerDown}
	onpointermove={handlePointerMove}
	onpointerup={cancelLongPress}
	onpointercancel={cancelLongPress}
	onclickcapture={handleClickCapture}
/>

{#key contextMenuAnchor}
	{#if contextMenuAnchor && contextMenuItem}
		{@const item = contextMenuItem}
		<ContextMenuSurface
			ariaLabel={item.kind === 'track'
				? `Actions for ${item.track.title}`
				: `Actions for ${item.name}`}
			{theme}
			appearance="compact"
			anchor={contextMenuAnchor}
			anchorOffsetPx={CONTEXT_MENU_GAP_PX}
			canOpenSubmenu={playlists.length > 0 && pendingPlaylistId === null}
			onClose={closeContextMenu}
		>
			{#snippet children(menu)}
				{#if item.kind === 'track'}
					<button
						class="menu-action"
						role="menuitem"
						tabindex="-1"
						type="button"
						disabled={isIllustrative || item.track.playbackAvailable === false}
						onpointerenter={menu.closeSubmenu}
						onfocus={menu.closeSubmenu}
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
						disabled={isIllustrative || item.track.playbackAvailable === false}
						onpointerenter={menu.closeSubmenu}
						onfocus={menu.closeSubmenu}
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
						disabled={isIllustrative || item.track.playbackAvailable === false}
						onpointerenter={menu.closeSubmenu}
						onfocus={menu.closeSubmenu}
						onclick={() => dispatchAction('queue')}
					>
						<Icon class="menu-icon" icon={queueIcon} aria-hidden="true" />
						<span
							>{item.kind === 'track' && item.queueSection === 'Manual'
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
						onpointerenter={menu.closeSubmenu}
						onfocus={menu.closeSubmenu}
						onclick={() => dispatchAction('favorite')}
					>
						<Icon class="menu-icon" icon={heartIcon} aria-hidden="true" />
						<span
							>{isFavorites || isContextTrackLiked
								? 'Remove from favorites'
								: 'Add to favorites'}</span
						>
					</button>
					<button
						class="menu-action"
						role="menuitem"
						tabindex="-1"
						aria-haspopup="menu"
						aria-expanded={menu.isSubmenuOpen}
						disabled={playlists.length === 0 || pendingPlaylistId !== null}
						onpointerenter={menu.openSubmenu}
						onfocus={menu.cancelSubmenuClose}
						onclick={menu.openSubmenu}
					>
						<Icon class="menu-icon" icon={addToPlaylistIcon} aria-hidden="true" />
						<span>Add to playlist</span>
						<Icon class="submenu-chevron" icon={rightIcon} aria-hidden="true" />
					</button>
					{#if item.queueEntryId}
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
					{#if item.playlistId}
						<button
							class="menu-action"
							role="menuitem"
							tabindex="-1"
							type="button"
							disabled={isIllustrative ||
								!item.canRemoveFromPlaylist ||
								pendingTrackId === item.track.id ||
								playlistMutations.isLocked('remove', item.playlistId, item.track.id)}
							onclick={removeTrackFromPlaylist}
						>
							<Icon class="menu-icon" icon={deleteIcon} aria-hidden="true" />
							<span>Remove from playlist</span>
						</button>
					{/if}
				{:else if item.kind === 'playlist'}
					{#if item.trackCount !== null && item.trackCount > 0}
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
					{#if item.isOwned}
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
						disabled={isIllustrative || item.tracks.length === 0}
						onpointerenter={menu.closeSubmenu}
						onfocus={menu.closeSubmenu}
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
						disabled={isIllustrative || item.tracks.length === 0}
						onpointerenter={menu.closeSubmenu}
						onfocus={menu.closeSubmenu}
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
						disabled={isIllustrative || item.tracks.length === 0}
						onpointerenter={menu.closeSubmenu}
						onfocus={menu.closeSubmenu}
						onclick={() => dispatchAction('queue')}
					>
						<Icon class="menu-icon" icon={queueIcon} aria-hidden="true" />
						<span>Add to queue</span>
					</button>
				{/if}
			{/snippet}

			{#snippet submenu(placement)}
				<PlaylistPicker
					{playlists}
					ariaLabel="Add to playlist"
					anchorPosition={placement.anchorPosition}
					{isIllustrative}
					{pendingPlaylistId}
					pickerTop={placement.topPx}
					placement={placement.side}
					onPointerEnter={placement.onPointerEnter}
					onPointerLeave={placement.onPointerLeave}
					onSelect={addTrackToPlaylist}
				/>
			{/snippet}
		</ContextMenuSurface>
	{/if}
{/key}

<span class="musify-visually-hidden" aria-live="polite">{message}</span>

<style>
	.menu-action {
		--musify-context-menu-icon-size: 18px;
		--musify-context-menu-submenu-icon-size: 14px;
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
		opacity: var(--musify-disabled-opacity-low);
	}
</style>
