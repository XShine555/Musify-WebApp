<script lang="ts">
	import Icon from '@iconify/svelte';
	import rightIcon from '@iconify-icons/ant-design/right-outlined';
	import playNextIcon from '@iconify-icons/material-symbols/format-list-bulleted-add';
	import queueIcon from '@iconify-icons/material-symbols/playlist-add';

	import PlaylistPicker from '#lib/components/playlists/PlaylistPicker.svelte';
	import ContextMenuSurface from '#lib/components/ui/ContextMenuSurface.svelte';
	import type { Playlist } from '#lib/data/playlists';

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
</script>

<ContextMenuSurface
	ariaLabel={`Actions for ${albumTitle}`}
	{menuId}
	appearance="roomy"
	{anchor}
	anchorOffsetPx={0}
	canOpenSubmenu={playlists.length > 0 && pendingPlaylistId === null}
	{onClose}
>
	{#snippet children(menu)}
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
			aria-expanded={menu.isSubmenuOpen}
			disabled={playlists.length === 0 || pendingPlaylistId !== null}
			onpointerenter={menu.openSubmenu}
			onfocus={menu.cancelSubmenuClose}
			onclick={menu.openSubmenu}
		>
			<span class="playlist-label">Add album to a playlist</span>
			<Icon icon={rightIcon} aria-hidden="true" />
		</button>
	{/snippet}

	{#snippet submenu(placement)}
		<PlaylistPicker
			{playlists}
			ariaLabel="Add album to a playlist"
			anchorPosition={placement.anchorPosition}
			{isIllustrative}
			{pendingPlaylistId}
			pickerTop={placement.topPx}
			placement={placement.side}
			onPointerEnter={placement.onPointerEnter}
			onPointerLeave={placement.onPointerLeave}
			onSelect={onAddToPlaylist}
		/>
	{/snippet}
</ContextMenuSurface>

<style>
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
