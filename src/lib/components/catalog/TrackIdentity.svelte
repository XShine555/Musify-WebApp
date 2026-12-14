<script lang="ts">
	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import { coverSrcAtSize, type ArtworkSize } from '#lib/data/artwork';
	import type { PlaybackTrack } from '#lib/types/music';

	type Props = {
		track: PlaybackTrack;
		density?: 'compact' | 'card';
		coverSize?: ArtworkSize;
	};

	let { track, density = 'card', coverSize = 'medium' }: Props = $props();
</script>

<span class="identity" class:compact={density === 'compact'}>
	<span class="cover" data-bone="shape" aria-hidden="true"
		><CoverImage src={coverSrcAtSize(track.coverSrc, coverSize)} /></span
	>
	<span class="details">
		<span class="title" data-bone="text">{track.title}</span>
		<span class="artist" data-bone="text">{track.artist}</span>
	</span>
</span>

<style>
	.identity {
		--musify-track-identity-artist-line-height: 17px;

		box-sizing: border-box;
		display: flex;
		flex: 1 1 0;
		align-items: center;
		gap: var(--musify-spacing-small);
		min-width: 0;
		color: var(--musify-color-text-primary);
		text-align: left;
	}
	.cover {
		box-sizing: border-box;
		display: block;
		flex: 0 0 var(--musify-track-identity-cover-size, 64px);
		width: var(--musify-track-identity-cover-size, 64px);
		height: var(--musify-track-identity-cover-size, 64px);
		overflow: hidden;
		border-radius: var(--musify-radius-small);
		background: var(--musify-color-bg-image-placeholder);
	}
	.details {
		display: flex;
		flex: 1 1 0;
		flex-direction: column;
		gap: var(--musify-spacing-extra-extra-small);
		min-width: 0;
	}
	.title,
	.artist {
		display: block;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.title {
		font-size: var(--musify-font-size-medium);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-size21);
	}
	.artist {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-label);
		line-height: var(--musify-track-identity-artist-line-height);
	}
	.identity.compact {
		--musify-track-identity-compact-cover-size: var(
			--musify-track-identity-cover-size,
			var(--musify-data-table-cover-size)
		);
	}
	.compact .cover {
		flex-basis: var(--musify-track-identity-compact-cover-size);
		width: var(--musify-track-identity-compact-cover-size);
		height: var(--musify-track-identity-compact-cover-size);
	}
	.compact .details {
		gap: var(--musify-spacing-minimal);
	}
	.compact .title {
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
	}
	.compact .artist {
		font-size: var(--musify-font-size-extra-small);
		line-height: var(--musify-line-height-heading-small);
	}
	@container application (max-width: 1024px) {
		:not(.compact) > .cover {
			flex-basis: var(--musify-track-identity-cover-size, 48px);
			width: var(--musify-track-identity-cover-size, 48px);
			height: var(--musify-track-identity-cover-size, 48px);
		}
	}
</style>
