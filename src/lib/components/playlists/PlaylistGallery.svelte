<script lang="ts">
	import { getContext } from 'svelte';

	import { isPlaceholder } from '#lib/data/placeholders';
	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import { coverSrcAtSize, type ArtworkSize } from '#lib/data/artwork';
	import { MUSIC_MENU_CONTEXT, type MusicMenu } from '#lib/collections/music-menu.svelte.ts';
	import type { Playlist } from '#lib/data/playlists';
	import { formatSongCount } from '#lib/data/tracks';
	import { resolveHref } from '#lib/utils/resolve-href';

	type Props = {
		playlists: readonly Playlist[];
		coverSize?: ArtworkSize;
		/** Names the owner of each playlist, for lists that mix the playlists of several users. */
		showsOwner?: boolean;
	};
	let { playlists, coverSize = 'medium', showsOwner = false }: Props = $props();

	const musicMenu = getContext<MusicMenu>(MUSIC_MENU_CONTEXT);
</script>

<div class="gallery" aria-label={showsOwner ? 'Playlists' : 'Your playlists'}>
	{#each playlists as playlist (playlist.id)}
		<a
			class="card"
			class:musify-skeleton={isPlaceholder(playlist.id)}
			inert={isPlaceholder(playlist.id)}
			href={resolveHref(`/playlists/${encodeURIComponent(playlist.id)}`)}
			{@attach musicMenu.opens(() => ({ kind: 'playlist', ...playlist }))}
		>
			<span class="cover" data-bone="shape" aria-hidden="true">
				<CoverImage src={coverSrcAtSize(playlist.coverSrc, coverSize)} type="playlist" />
			</span>
			<span class="details">
				<span class="title" data-bone="text">{playlist.name}</span>
				<span class="count musify-truncate" data-bone="text"
					>{showsOwner ? `${playlist.ownerName} · ` : ''}{formatSongCount(
						playlist.trackCount
					)}</span
				>
			</span>
		</a>
	{/each}
</div>

<style>
	.gallery {
		--musify-gallery-display-default: flex;
		--musify-gallery-flex-direction-default: row;
		--musify-gallery-align-items-default: stretch;
		--musify-gallery-align-content-default: normal;
		--musify-gallery-grid-template-columns-default: none;
		--musify-gallery-overflow-x-default: auto;
		--musify-gallery-gap-default: var(--musify-spacing-medium);
		--musify-gallery-card-flex-basis-default: 205px;
		--musify-gallery-card-min-height-default: 282px;
		--musify-gallery-card-width-default: auto;
		--musify-gallery-card-height-default: auto;
		--musify-gallery-card-min-width-default: auto;
		--musify-gallery-card-padding-default: var(--musify-spacing-compact);
		--musify-gallery-card-padding-bottom-default: var(--musify-spacing-extra-large-plus);
		--musify-gallery-card-radius-default: 15px;
		--musify-gallery-card-flex-direction-default: column;
		--musify-gallery-card-align-items-default: stretch;
		--musify-gallery-card-gap-default: var(--musify-spacing-extra-small);
		--musify-gallery-card-cover-width-default: 185px;
		--musify-gallery-card-cover-height-default: 185px;
		--musify-gallery-card-cover-aspect-ratio-default: auto;
		--musify-gallery-card-cover-radius-default: 13px;
		--musify-gallery-card-details-flex-default: 0 1 auto;
		--musify-gallery-card-details-min-width-default: auto;

		display: var(--musify-gallery-display, var(--musify-gallery-display-default));
		flex-direction: var(
			--musify-gallery-flex-direction,
			var(--musify-gallery-flex-direction-default)
		);
		align-items: var(--musify-gallery-align-items, var(--musify-gallery-align-items-default));
		align-content: var(--musify-gallery-align-content, var(--musify-gallery-align-content-default));
		grid-template-columns: var(
			--musify-gallery-grid-template-columns,
			var(--musify-gallery-grid-template-columns-default)
		);
		gap: var(--musify-gallery-gap, var(--musify-gallery-gap-default));
		overflow-x: var(--musify-gallery-overflow-x, var(--musify-gallery-overflow-x-default));
	}
	.card {
		box-sizing: border-box;
		display: flex;
		flex-direction: var(
			--musify-gallery-card-flex-direction,
			var(--musify-gallery-card-flex-direction-default)
		);
		align-items: var(
			--musify-gallery-card-align-items,
			var(--musify-gallery-card-align-items-default)
		);
		flex: 0 0 var(--musify-gallery-card-flex-basis, var(--musify-gallery-card-flex-basis-default));
		gap: var(--musify-gallery-card-gap, var(--musify-gallery-card-gap-default));
		width: var(--musify-gallery-card-width, var(--musify-gallery-card-width-default));
		height: var(--musify-gallery-card-height, var(--musify-gallery-card-height-default));
		min-width: var(--musify-gallery-card-min-width, var(--musify-gallery-card-min-width-default));
		min-height: var(
			--musify-gallery-card-min-height,
			var(--musify-gallery-card-min-height-default)
		);
		padding: var(--musify-gallery-card-padding, var(--musify-gallery-card-padding-default));
		padding-bottom: var(
			--musify-gallery-card-padding-bottom,
			var(--musify-gallery-card-padding-bottom-default)
		);
		border-radius: var(--musify-gallery-card-radius, var(--musify-gallery-card-radius-default));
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
		width: var(--musify-gallery-card-cover-width, var(--musify-gallery-card-cover-width-default));
		height: var(
			--musify-gallery-card-cover-height,
			var(--musify-gallery-card-cover-height-default)
		);
		aspect-ratio: var(
			--musify-gallery-card-cover-aspect-ratio,
			var(--musify-gallery-card-cover-aspect-ratio-default)
		);
		flex-shrink: 0;
		border-radius: var(
			--musify-gallery-card-cover-radius,
			var(--musify-gallery-card-cover-radius-default)
		);
		background: var(--musify-color-bg-image-placeholder);
		overflow: hidden;
	}
	.details {
		display: flex;
		flex-direction: column;
		flex: var(--musify-gallery-card-details-flex, var(--musify-gallery-card-details-flex-default));
		min-width: var(
			--musify-gallery-card-details-min-width,
			var(--musify-gallery-card-details-min-width-default)
		);
		gap: var(--musify-spacing-minimal);
	}
	.title {
		font-size: var(--musify-font-size-navigation);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-size21);
		overflow: var(--musify-gallery-card-copy-overflow, hidden);
		white-space: var(--musify-gallery-card-copy-white-space, nowrap);
		text-overflow: var(--musify-gallery-card-copy-text-overflow, ellipsis);
	}
	.count {
		font-size: var(--musify-font-size-caption);
		line-height: var(--musify-line-height-medium);
		color: var(--musify-color-text-secondary);
		overflow: var(--musify-gallery-card-copy-overflow, visible);
		white-space: var(--musify-gallery-card-copy-white-space, normal);
		text-overflow: var(--musify-gallery-card-copy-text-overflow, clip);
	}
</style>
