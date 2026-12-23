<script lang="ts">
	import Icon from '@iconify/svelte';
	import plusIcon from '@iconify-icons/material-symbols/add-rounded';

	import AlbumCard from '#lib/components/albums/AlbumCard.svelte';
	import type { AlbumSummary } from '#lib/data/albums';
	import type { Playlist } from '#lib/data/playlists';
	import { resolveHref } from '#lib/utils/resolve-href';

	type Props = {
		albums: readonly AlbumSummary[];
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
	{#if createHref}<a class="card create" href={resolveHref(createHref)}
			><span class="cover"><Icon icon={plusIcon} /></span><span class="details"
				><span class="title">Create album</span><span class="artist">Add a new album</span></span
			></a
		>{/if}
	{#each albums as album (album.id)}
		<AlbumCard {album} {playlists} {isIllustrative} {enableContextMenu} />
	{/each}
</div>

<style>
	.gallery {
		display: var(--musify-gallery-display, flex);
		flex-direction: var(--musify-gallery-flex-direction, row);
		align-items: var(--musify-gallery-align-items, flex-start);
		align-content: var(--musify-gallery-align-content, normal);
		grid-template-columns: var(--musify-gallery-grid-template-columns, none);
		gap: var(--musify-gallery-gap, var(--musify-spacing-medium));
		overflow-x: var(--musify-gallery-overflow-x, auto);
	}
	.create {
		--musify-album-create-card-flex-basis-default: 205px;
		--musify-album-create-card-width-default: auto;
		--musify-album-create-card-height-default: auto;
		--musify-album-create-card-min-width-default: auto;
		--musify-album-create-card-min-height-default: 282px;
		--musify-album-create-card-padding-default: var(--musify-spacing-compact);
		--musify-album-create-card-padding-bottom-default: var(--musify-spacing-extra-large-plus);
		--musify-album-create-card-radius-default: 15px;
		--musify-album-create-cover-width-default: 185px;
		--musify-album-create-cover-height-default: 185px;
		--musify-album-create-cover-aspect-ratio-default: auto;
		--musify-album-create-cover-radius-default: 13px;
		--musify-album-create-card-gap-default: var(--musify-spacing-extra-small);
		--musify-album-create-icon-size: 36px;
		box-sizing: border-box;
		display: flex;
		flex: 0 0
			var(--musify-gallery-card-flex-basis, var(--musify-album-create-card-flex-basis-default));
		flex-direction: var(--musify-gallery-card-flex-direction, column);
		align-items: var(--musify-gallery-card-align-items, stretch);
		gap: var(--musify-gallery-card-gap, var(--musify-album-create-card-gap-default));
		width: var(--musify-gallery-card-width, var(--musify-album-create-card-width-default));
		height: var(--musify-gallery-card-height, var(--musify-album-create-card-height-default));
		min-width: var(
			--musify-gallery-card-min-width,
			var(--musify-album-create-card-min-width-default)
		);
		min-height: var(
			--musify-gallery-card-min-height,
			var(--musify-album-create-card-min-height-default)
		);
		padding: var(--musify-gallery-card-padding, var(--musify-album-create-card-padding-default));
		padding-bottom: var(
			--musify-gallery-card-padding-bottom,
			var(--musify-album-create-card-padding-bottom-default)
		);
		overflow: hidden;
		border-radius: var(
			--musify-gallery-card-radius,
			var(--musify-album-create-card-radius-default)
		);
		background: var(--musify-card-background, var(--musify-color-bg-surface));
		color: var(--musify-color-text-primary);
		font: inherit;
		text-align: left;
		text-decoration: none;
	}
	.create .cover {
		box-sizing: border-box;
		display: flex;
		flex: 0 0 auto;
		align-items: center;
		justify-content: center;
		width: var(--musify-gallery-card-cover-width, var(--musify-album-create-cover-width-default));
		height: var(
			--musify-gallery-card-cover-height,
			var(--musify-album-create-cover-height-default)
		);
		aspect-ratio: var(
			--musify-gallery-card-cover-aspect-ratio,
			var(--musify-album-create-cover-aspect-ratio-default)
		);
		overflow: hidden;
		border-radius: var(
			--musify-gallery-card-cover-radius,
			var(--musify-album-create-cover-radius-default)
		);
		background: var(--musify-color-bg-image-placeholder);
	}
	.create .cover :global(svg) {
		width: var(--musify-album-create-icon-size);
		height: var(--musify-album-create-icon-size);
	}
	.create .details {
		display: flex;
		flex: var(--musify-gallery-card-details-flex, 0 1 auto);
		flex-direction: column;
		min-width: var(--musify-gallery-card-details-min-width, auto);
		gap: var(--musify-spacing-minimal);
	}
	.create .title {
		overflow: var(--musify-gallery-card-copy-overflow, hidden);
		font-size: var(--musify-font-size-navigation);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-size21);
		text-overflow: var(--musify-gallery-card-copy-text-overflow, ellipsis);
		white-space: var(--musify-gallery-card-copy-white-space, nowrap);
	}
	.create .artist {
		overflow: var(--musify-gallery-card-copy-overflow, visible);
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-caption);
		line-height: var(--musify-line-height-medium);
		text-overflow: var(--musify-gallery-card-copy-text-overflow, clip);
		white-space: var(--musify-gallery-card-copy-white-space, normal);
	}
	.create:hover,
	.create:focus-visible {
		background: var(--musify-color-bg-hover);
	}
	.create .cover {
		color: var(--musify-color-icon-secondary);
	}
</style>
