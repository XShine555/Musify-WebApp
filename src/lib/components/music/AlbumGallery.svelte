<script lang="ts">
	import AlbumCard from '#lib/components/music/AlbumCard.svelte';
	import Icon from '@iconify/svelte';
	import plusIcon from '@iconify-icons/ant-design/plus-outlined';
	import type { AlbumCard as Album } from '#lib/data/albums';
	import type { Playlist } from '#lib/data/playlists';

	type Props = {
		albums: readonly Album[];
		playlists?: readonly Playlist[];
		isIllustrative?: boolean;
		enableContextMenu?: boolean;
		createHref?: string;
	};
	let {
		albums,
		playlists = [],
		isIllustrative = false,
		enableContextMenu = false,
		createHref
	}: Props = $props();
</script>

<div class="gallery" aria-label="Albums">
	{#if createHref}<a class="card create" href={createHref}
			><span class="cover"><Icon icon={plusIcon} width="36" height="36" /></span><span
				class="details"
				><span class="title">Create album</span><span class="artist">Add a new album</span></span
			></a
		>{/if}
	{#each albums as album (album.id)}
		<AlbumCard {album} {playlists} {isIllustrative} {enableContextMenu} />
	{/each}
</div>

<style>
	.gallery {
		display: flex;
		align-items: flex-start;
		gap: var(--musify-spacing-medium);
		overflow-x: auto;
	}
	.create {
		box-sizing: border-box;
		display: flex;
		flex: 0 0 205px;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
		min-height: 282px;
		padding: var(--musify-spacing-compact);
		padding-bottom: var(--musify-spacing-extra-large-plus);
		overflow: hidden;
		border-radius: 15px;
		background: var(--musify-card-background, var(--musify-color-bg-surface));
		color: var(--musify-color-text-primary);
		font: inherit;
		text-align: left;
		text-decoration: none;
	}
	.create .cover {
		box-sizing: border-box;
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
	.create .details {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-minimal);
	}
	.create .title {
		overflow: hidden;
		font-size: var(--musify-font-size-navigation);
		font-weight: 500;
		line-height: var(--musify-line-height-size21);
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.create .artist {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-caption);
		line-height: var(--musify-line-height-medium);
	}
	.create:hover,
	.create:focus-visible {
		background: var(--musify-color-bg-hover);
	}
	.create .cover {
		color: var(--musify-color-icon-secondary);
	}
</style>
