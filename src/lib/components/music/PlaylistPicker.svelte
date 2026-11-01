<script lang="ts">
	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import EmptyCover from '#lib/components/ui/EmptyCover.svelte';
	import type { Playlist } from '#lib/data/playlists';

	type Props = {
		playlists: readonly Playlist[];
		isIllustrative: boolean;
		pendingPlaylistId: string | null;
		onPointerEnter?: () => void;
		onPointerLeave?: () => void;
		onSelect: (playlistId: string) => void;
	};

	let {
		playlists,
		isIllustrative,
		pendingPlaylistId,
		onPointerEnter = () => {},
		onPointerLeave = () => {},
		onSelect
	}: Props = $props();
</script>

<div
	class="picker"
	role="menu"
	tabindex="-1"
	aria-label="Añadir álbum a una playlist"
	onpointerenter={onPointerEnter}
	onpointerleave={onPointerLeave}
>
	{#each playlists as playlist (playlist.id)}
		<button
			class="playlist-row"
			role="menuitem"
			type="button"
			disabled={isIllustrative || pendingPlaylistId !== null}
			aria-busy={pendingPlaylistId === playlist.id}
			onclick={() => onSelect(playlist.id)}
		>
			<span class="artwork" aria-hidden="true">
				{#if playlist.coverSrc}
					<CoverImage src={playlist.coverSrc} type="playlist" />
				{:else}
					<EmptyCover type="playlist" />
				{/if}
			</span>
			<span class="name">{playlist.name}</span>
		</button>
	{/each}
</div>

<style>
	.picker {
		box-sizing: border-box;
		position: absolute;
		top: 79px;
		left: calc(100% + 8px);
		z-index: 1;
		display: flex;
		flex-direction: column;
		gap: 2px;
		width: 240px;
		height: auto;
		max-height: 192px;
		padding: 8px;
		overflow-y: auto;
		font-size: var(--musify-font-size-extra-small);
		line-height: var(--musify-line-height-medium);
		border: 1px solid var(--musify-color-border-subtle);
		border-radius: var(--musify-radius-large);
		background: var(--musify-color-bg-dropdown);
	}
	.playlist-row {
		box-sizing: border-box;
		display: flex;
		flex: 0 0 42px;
		align-items: center;
		gap: 10px;
		width: 100%;
		padding: 5px 8px;
		border: 0;
		border-radius: var(--musify-radius-small);
		background: transparent;
		color: var(--musify-color-text-primary);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.playlist-row:hover:not(:disabled),
	.playlist-row:focus-visible:not(:disabled) {
		background: var(--musify-color-bg-hover);
		outline: none;
	}
	.playlist-row:disabled {
		cursor: not-allowed;
	}
	.artwork {
		display: block;
		flex: 0 0 32px;
		width: 32px;
		height: 32px;
		overflow: hidden;
		border-radius: 4px;
		background: var(--musify-color-bg-image-placeholder);
	}
	.name {
		min-width: 0;
		overflow: hidden;
		font-weight: 500;
		letter-spacing: var(--musify-letter-spacing-normal);
		text-overflow: ellipsis;
		white-space: nowrap;
	}
</style>
