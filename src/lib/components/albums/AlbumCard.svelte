<script lang="ts">
	import { getContext } from 'svelte';

	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import { MUSIC_MENU_CONTEXT, type MusicMenu } from '#lib/collections/music-menu.svelte.ts';
	import type { AlbumSummary } from '#lib/data/albums';
	import { isPlaceholder } from '#lib/data/placeholders';
	import { formatSongCount } from '#lib/data/tracks';
	import { resolveHref } from '#lib/utils/resolve-href';

	type Props = {
		album: AlbumSummary;
		/** The menu adds the album to playlists, which the API only allows with the viewer's own albums. */
		hasMenu?: boolean;
		mobile?: boolean;
	};

	let { album, hasMenu = false, mobile = false }: Props = $props();

	const musicMenu = getContext<MusicMenu>(MUSIC_MENU_CONTEXT);
	const albumHref = $derived(resolveHref(`/albums/${encodeURIComponent(album.id)}`));
	const isMenuOpen = $derived.by(() => {
		const item = musicMenu.current?.item;

		return item?.kind === 'album' && item.album.id === album.id;
	});
</script>

{#if mobile}
	<a
		class="mobile-card"
		class:musify-skeleton={isPlaceholder(album.id)}
		inert={isPlaceholder(album.id)}
		href={albumHref}
		aria-label={`${album.title}, ${formatSongCount(album.trackCount)}`}
	>
		<span class="mobile-cover" data-bone="shape" aria-hidden="true">
			<CoverImage src={album.coverSrc} type="album" />
		</span>
		<span class="mobile-details">
			<span class="mobile-title musify-truncate" data-bone="text">{album.title}</span>
			<span class="mobile-count" data-bone="text">{formatSongCount(album.trackCount)}</span>
		</span>
	</a>
{:else}
	<a
		class="card"
		class:musify-skeleton={isPlaceholder(album.id)}
		class:title-only={!album.artist}
		inert={isPlaceholder(album.id)}
		href={albumHref}
		aria-haspopup={hasMenu ? 'menu' : undefined}
		aria-expanded={hasMenu ? isMenuOpen : undefined}
		{@attach hasMenu && musicMenu.opens(() => ({ kind: 'album', album }))}
	>
		<span class="cover" data-bone="shape" aria-hidden="true">
			<CoverImage src={album.coverSrc} type="album" />
		</span>
		<span class="details">
			<span class="title" data-bone="text">{album.title}</span>
			{#if album.artist}<span class="artist" data-bone="text">{album.artist}</span>{/if}
		</span>
	</a>
{/if}

<style>
	.card {
		--musify-album-card-flex-basis-default: 205px;
		--musify-album-card-width-default: auto;
		--musify-album-card-height-default: auto;
		--musify-album-card-min-width-default: auto;
		--musify-album-card-min-height-default: 282px;
		--musify-album-card-padding-default: var(--musify-spacing-compact);
		--musify-album-card-padding-bottom-default: var(--musify-spacing-extra-large-plus);
		--musify-album-card-radius-default: 15px;
		--musify-album-card-cover-width-default: 185px;
		--musify-album-card-cover-height-default: 185px;
		--musify-album-card-cover-aspect-ratio-default: auto;
		--musify-album-card-cover-radius-default: 13px;
		--musify-album-card-gap-default: var(--musify-spacing-extra-small);
		--musify-album-card-focus-ring-offset: 3px;
		box-sizing: border-box;
		display: flex;
		flex: 0 0 var(--musify-gallery-card-flex-basis, var(--musify-album-card-flex-basis-default));
		flex-direction: var(--musify-gallery-card-flex-direction, column);
		align-items: var(--musify-gallery-card-align-items, stretch);
		gap: var(--musify-gallery-card-gap, var(--musify-album-card-gap-default));
		width: var(--musify-gallery-card-width, var(--musify-album-card-width-default));
		height: var(--musify-gallery-card-height, var(--musify-album-card-height-default));
		min-width: var(--musify-gallery-card-min-width, var(--musify-album-card-min-width-default));
		min-height: var(--musify-gallery-card-min-height, var(--musify-album-card-min-height-default));
		padding: var(--musify-gallery-card-padding, var(--musify-album-card-padding-default));
		padding-bottom: var(
			--musify-gallery-card-padding-bottom,
			var(--musify-album-card-padding-bottom-default)
		);
		overflow: hidden;
		border: 0;
		border-radius: var(--musify-gallery-card-radius, var(--musify-album-card-radius-default));
		background: var(--musify-card-background, var(--musify-color-bg-surface));
		color: var(--musify-color-text-primary);
		font: inherit;
		text-align: left;
		text-decoration: none;
	}
	/* Without a subtitle the card ends right after the title. */
	.card.title-only {
		--musify-album-card-min-height-default: auto;
		--musify-album-card-padding-bottom-default: var(--musify-spacing-compact);
	}
	.mobile-card {
		--musify-album-mobile-card-min-height: 88px;
		--musify-album-mobile-cover-size: 64px;
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-small);
		width: 100%;
		min-height: var(--musify-album-mobile-card-min-height);
		padding: var(--musify-spacing-small);
		border-radius: var(--musify-radius-medium);
		background: var(--musify-card-background, var(--musify-color-bg-surface));
		color: var(--musify-color-text-primary);
		text-decoration: none;
	}
	.mobile-cover {
		display: flex;
		flex: 0 0 var(--musify-album-mobile-cover-size);
		align-items: center;
		justify-content: center;
		width: var(--musify-album-mobile-cover-size);
		height: var(--musify-album-mobile-cover-size);
		overflow: hidden;
		border-radius: var(--musify-radius-small);
		background: var(--musify-color-bg-raised);
	}
	.mobile-details {
		display: flex;
		min-width: 0;
		flex: 1;
		flex-direction: column;
		gap: var(--musify-spacing-extra-extra-small);
	}
	.mobile-title {
		font-size: var(--musify-font-size-heading-small);
		font-weight: var(--musify-font-weight-semi-bold);
		line-height: var(--musify-line-height-metric);
	}
	.mobile-count {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
	}
	.card:focus-visible {
		background: var(--musify-color-bg-hover);
	}
	@media (hover: hover) and (pointer: fine) {
		.card:hover {
			background: var(--musify-color-bg-hover);
		}
	}
	.card,
	.mobile-card {
		--musify-focus-ring-offset-current: var(--musify-album-card-focus-ring-offset);
	}
	.cover {
		display: flex;
		flex: 0 0 auto;
		align-items: center;
		justify-content: center;
		width: var(--musify-gallery-card-cover-width, var(--musify-album-card-cover-width-default));
		height: var(--musify-gallery-card-cover-height, var(--musify-album-card-cover-height-default));
		aspect-ratio: var(
			--musify-gallery-card-cover-aspect-ratio,
			var(--musify-album-card-cover-aspect-ratio-default)
		);
		overflow: hidden;
		border-radius: var(
			--musify-gallery-card-cover-radius,
			var(--musify-album-card-cover-radius-default)
		);
		background: var(--musify-color-bg-image-placeholder);
	}
	.details {
		display: flex;
		flex: var(--musify-gallery-card-details-flex, 0 1 auto);
		flex-direction: column;
		min-width: var(--musify-gallery-card-details-min-width, auto);
		gap: var(--musify-spacing-minimal);
	}
	.title {
		overflow: var(--musify-gallery-card-copy-overflow, hidden);
		font-size: var(--musify-font-size-navigation);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-size21);
		text-overflow: var(--musify-gallery-card-copy-text-overflow, ellipsis);
		white-space: var(--musify-gallery-card-copy-white-space, nowrap);
	}
	.artist {
		overflow: var(--musify-gallery-card-copy-overflow, visible);
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-caption);
		line-height: var(--musify-line-height-medium);
		text-overflow: var(--musify-gallery-card-copy-text-overflow, clip);
		white-space: var(--musify-gallery-card-copy-white-space, normal);
	}
</style>
