<script lang="ts">
	import Icon, { type IconifyIcon } from '@iconify/svelte';
	import playIcon from '@iconify-icons/material-symbols/play-arrow';
	import deleteIcon from '@iconify-icons/material-symbols/delete-rounded';
	import rightIcon from '@iconify-icons/material-symbols/chevron-right-rounded';
	import shareIcon from '@iconify-icons/material-symbols/share-rounded';
	import playNextIcon from '@iconify-icons/material-symbols/format-list-bulleted-add';
	import addToPlaylistIcon from '@iconify-icons/material-symbols/playlist-add';
	import queueIcon from '@iconify-icons/material-symbols/playlist-play';
	import heartIcon from '@iconify-icons/material-symbols/favorite-rounded';

	import PlaylistPicker from '#lib/components/playlists/PlaylistPicker.svelte';
	import ContextMenuSurface, {
		type ContextMenuController
	} from '#lib/components/ui/ContextMenuSurface.svelte';
	import type { MusicCommands } from '#lib/collections/music-commands.svelte.ts';
	import type { MusicMenu } from '#lib/collections/music-menu.svelte.ts';
	import type { Playlist } from '#lib/data/playlists';
	import type { PlaybackSession } from '#lib/player/session.svelte.ts';
	import type { MutationCoordinator } from '#lib/collections/mutations.svelte.ts';
	import type { MusicMenuAction, MusicMenuItem } from '#lib/types/music-interaction';
	import { resolveHref } from '#lib/utils/resolve-href';
	import { CONTEXT_MENU_GAP_PX } from '#lib/utils/context-menu-position';

	type Props = {
		menu: MusicMenu;
		commands: MusicCommands;
		playback: PlaybackSession;
		playlists: readonly Playlist[];
		mutations: MutationCoordinator;
		onDeletePlaylist: (playlist: { id: string; name: string }) => void;
	};

	type MenuRow = {
		label: string;
		icon: IconifyIcon;
		isDisabled?: boolean;
		unavailableReason?: string;
		onSelect: () => void;
	};

	let { menu, commands, playback, playlists, mutations, onDeletePlaylist }: Props = $props();

	const canAddToPlaylist = $derived(playlists.length > 0 && commands.pendingPlaylistId === null);

	function describeItem(item: MusicMenuItem): string {
		switch (item.kind) {
			case 'track':
				return item.track.title;
			case 'album':
				return item.album.title;
			case 'playlist':
			case 'mix':
				return item.name;
		}
	}

	function run(item: MusicMenuItem, action: MusicMenuAction) {
		menu.close({ restoreFocus: true });
		commands.runAction(item, action);
	}

	function describePlaybackRows(options: {
		item: MusicMenuItem;
		playLabel?: string;
		queueLabel?: string;
		isDisabled: boolean;
	}): MenuRow[] {
		const { item, playLabel, queueLabel = 'Add to queue', isDisabled } = options;
		const rows: MenuRow[] = [
			{
				label: 'Play next',
				icon: playNextIcon,
				isDisabled,
				onSelect: () => run(item, 'play-next')
			},
			{
				label: queueLabel,
				icon: item.kind === 'album' ? addToPlaylistIcon : queueIcon,
				isDisabled,
				onSelect: () => run(item, 'queue')
			}
		];

		return playLabel
			? [
					{ label: playLabel, icon: playIcon, isDisabled, onSelect: () => run(item, 'play') },
					...rows
				]
			: rows;
	}

	function describeTrackRows(item: Extract<MusicMenuItem, { kind: 'track' }>): MenuRow[] {
		const likedTrackIds = playback.librarySnapshot?.likedTrackIds;

		return [
			...describePlaybackRows({
				item,
				playLabel: 'Play now',
				queueLabel: item.queueEntry?.section === 'Manual' ? 'Move to end' : 'Add to queue',
				isDisabled: item.track.playbackAvailable === false
			}),
			{
				label: likedTrackIds?.includes(item.track.id)
					? 'Remove from favorites'
					: 'Add to favorites',
				icon: heartIcon,
				isDisabled: !likedTrackIds,
				onSelect: () => run(item, 'favorite')
			}
		];
	}

	function describePlaylistRows(item: Extract<MusicMenuItem, { kind: 'playlist' }>): MenuRow[] {
		// Only the viewer's own playlists can be private: every other one they reach is public.
		const libraryPlaylist = playlists.find((playlist) => playlist.id === item.id);
		const isOwned = libraryPlaylist?.role === 'Owner';
		const isPrivate = libraryPlaylist?.visibility === 'Private';
		const rows: MenuRow[] = [
			{
				label: 'Share playlist',
				icon: shareIcon,
				isDisabled: isPrivate,
				unavailableReason: isPrivate ? 'Make the playlist public to share it.' : undefined,
				onSelect: () => {
					const path = resolveHref(`/playlists/${encodeURIComponent(item.id)}`);
					menu.close({ restoreFocus: true });
					void commands.sharePlaylist(item, new URL(path, window.location.origin).href);
				}
			}
		];

		if (item.trackCount) {
			rows.unshift(
				...describePlaybackRows({
					item,
					playLabel: 'Play playlist',
					isDisabled: playback.librarySnapshot?.pendingPlaylistId !== null
				})
			);
		}

		if (isOwned) {
			rows.push({
				label: 'Delete playlist',
				icon: deleteIcon,
				onSelect: () => {
					menu.close({ restoreFocus: true });
					onDeletePlaylist({ id: item.id, name: item.name });
				}
			});
		}

		return rows;
	}

	/** The rows above the playlist submenu, or all of them when the item cannot join a playlist. */
	function describeRows(item: MusicMenuItem): MenuRow[] {
		switch (item.kind) {
			case 'track':
				return describeTrackRows(item);
			case 'playlist':
				return describePlaylistRows(item);
			case 'mix':
				return describePlaybackRows({
					item,
					playLabel: 'Play mix',
					isDisabled: item.tracks.length === 0
				});
			case 'album':
				return describePlaybackRows({ item, isDisabled: item.album.trackCount === 0 });
		}
	}

	/** The rows below the playlist submenu, which take a song out of where it is listed. */
	function describeRemovalRows(item: MusicMenuItem): MenuRow[] {
		if (item.kind !== 'track') {
			return [];
		}

		const { track, playlist, queueEntry } = item;
		const rows: MenuRow[] = [];

		if (queueEntry) {
			rows.push({
				label: 'Remove from queue',
				icon: deleteIcon,
				onSelect: () => run(item, 'remove-from-queue')
			});
		}

		if (playlist) {
			rows.push({
				label: 'Remove from playlist',
				icon: deleteIcon,
				isDisabled:
					!playlist.canRemove ||
					commands.pendingTrackId === track.id ||
					mutations.isLocked('remove', playlist.id, track.id),
				onSelect: () => run(item, 'remove-from-playlist')
			});
		}

		return rows;
	}

	function addToPlaylist(item: MusicMenuItem, playlistId: string) {
		menu.close({ restoreFocus: true });

		if (item.kind === 'track') {
			void commands.addTrackToPlaylist(playlistId, item.track);
		} else if (item.kind === 'album') {
			void commands.addAlbumToPlaylist(playlistId, item.album);
		}
	}
</script>

{#snippet actionRows(rows: MenuRow[], surface: ContextMenuController)}
	{#each rows as row (row.label)}
		<button
			class="menu-action"
			role="menuitem"
			tabindex="-1"
			type="button"
			disabled={row.isDisabled}
			title={row.unavailableReason}
			onpointerenter={surface.closeSubmenu}
			onfocus={surface.closeSubmenu}
			onclick={row.onSelect}
		>
			<Icon class="menu-icon" icon={row.icon} aria-hidden="true" />
			<span>{row.label}</span>
		</button>
	{/each}
{/snippet}

{#key menu.current}
	{#if menu.current}
		{@const { item, anchor } = menu.current}
		{@const playlistRowLabel =
			item.kind === 'album' ? 'Add album to a playlist' : 'Add to playlist'}
		<ContextMenuSurface
			ariaLabel={`Actions for ${describeItem(item)}`}
			appearance={item.kind === 'album' ? 'roomy' : 'compact'}
			{anchor}
			anchorOffsetPx={item.kind === 'album' ? 0 : CONTEXT_MENU_GAP_PX}
			canOpenSubmenu={canAddToPlaylist}
			onClose={(options) => menu.close(options)}
		>
			{#snippet children(surface)}
				{@render actionRows(describeRows(item), surface)}
				{#if item.kind === 'track' || item.kind === 'album'}
					<button
						class="menu-action"
						role="menuitem"
						tabindex="-1"
						type="button"
						aria-haspopup="menu"
						aria-expanded={surface.isSubmenuOpen}
						disabled={!canAddToPlaylist}
						onpointerenter={surface.openSubmenu}
						onfocus={surface.cancelSubmenuClose}
						onclick={surface.openSubmenu}
					>
						{#if item.kind === 'track'}
							<Icon class="menu-icon" icon={addToPlaylistIcon} aria-hidden="true" />
						{/if}
						<span class="musify-truncate">{playlistRowLabel}</span>
						<Icon class="submenu-chevron" icon={rightIcon} aria-hidden="true" />
					</button>
				{/if}
				{@render actionRows(describeRemovalRows(item), surface)}
			{/snippet}

			{#snippet submenu(placement)}
				<PlaylistPicker
					{playlists}
					ariaLabel={playlistRowLabel}
					anchorPosition={placement.anchorPosition}
					pendingPlaylistId={commands.pendingPlaylistId}
					pickerTop={placement.topPx}
					placement={placement.side}
					onPointerEnter={placement.onPointerEnter}
					onPointerLeave={placement.onPointerLeave}
					onSelect={(playlistId) => addToPlaylist(item, playlistId)}
				/>
			{/snippet}
		</ContextMenuSurface>
	{/if}
{/key}

<span class="musify-visually-hidden" aria-live="polite">{commands.message}</span>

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
		margin-top: var(--musify-context-menu-row-gap, var(--musify-spacing-extra-small));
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
	/* The album menu of the design has smaller, tighter rows. */
	:global([data-appearance='roomy'] > .menu-action) {
		flex-basis: 36px;
		padding: var(--musify-spacing-compact) var(--musify-spacing-extra-small);
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-extra-small);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-medium);
	}
	:global([data-appearance='roomy'] > .menu-action[aria-haspopup='menu']) {
		--musify-context-menu-submenu-icon-size: 16px;
	}
</style>
