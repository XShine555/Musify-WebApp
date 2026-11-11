<script lang="ts">
	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import { coverSrcAtSize, type ArtworkSize } from '#lib/data/artwork';
	import type { PlaylistSummary } from '#lib/data/playlists';
	import { themeHref } from '#lib/theme/navigation';

	type Props = {
		playlists: readonly (PlaylistSummary & { ownerLabel?: string })[];
		theme: 'dark' | 'light';
		ownerPrefix?: boolean;
		coverSize?: ArtworkSize;
	};
	let { playlists, theme, ownerPrefix = false, coverSize = 'medium' }: Props = $props();
</script>

<div class="gallery" aria-label="Your playlists">
	{#each playlists as playlist (playlist.id)}
		<a
			class="card"
			data-context-menu-kind="playlist"
			data-playlist-id={playlist.id}
			data-playlist-name={playlist.name}
			data-playlist-track-count={playlist.trackCount}
			data-playlist-owned={!playlist.ownerLabel}
			href={themeHref(`/playlists/${encodeURIComponent(playlist.id)}`, theme)}
		>
			<span class="cover" aria-hidden="true">
				<CoverImage src={coverSrcAtSize(playlist.coverSrc, coverSize)} type="playlist" />
			</span>
			<span class="details">
				<span class="title">{playlist.name}</span>
				{#if playlist.ownerLabel}<span class="count"
						>{ownerPrefix ? `By ${playlist.ownerLabel}` : playlist.ownerLabel}</span
					>{/if}
				<span class="count"
					>{playlist.trackCount} {playlist.trackCount === 1 ? 'song' : 'songs'}</span
				>
			</span>
		</a>
	{/each}
</div>

<style>
	.gallery {
		display: flex;
		gap: var(--musify-spacing-medium);
		overflow-x: auto;
	}
	.card {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		flex: 0 0 205px;
		gap: var(--musify-spacing-extra-small);
		min-height: 282px;
		padding: var(--musify-spacing-compact);
		padding-bottom: var(--musify-spacing-extra-large-plus);
		border-radius: 15px;
		background: var(--musify-card-background, var(--musify-color-bg-surface));
		color: var(--musify-color-text-primary);
		text-decoration: none;
		overflow: hidden;
	}
	.card:focus-visible {
		background: var(--musify-color-bg-hover);
	}
	@media (hover: hover) and (pointer: fine) {
		.card:hover {
			background: var(--musify-color-bg-hover);
		}
	}
	.cover {
		width: 185px;
		height: 185px;
		flex-shrink: 0;
		border-radius: 13px;
		background: var(--musify-color-bg-image-placeholder);
		overflow: hidden;
	}
	.details {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-minimal);
	}
	.title {
		font-size: var(--musify-font-size-navigation);
		font-weight: 500;
		line-height: var(--musify-line-height-size21);
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}
	.count {
		font-size: var(--musify-font-size-caption);
		line-height: var(--musify-line-height-medium);
		color: var(--musify-color-text-secondary);
	}
</style>
