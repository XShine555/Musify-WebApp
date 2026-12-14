<script lang="ts">
	import { isPlaceholder } from '#lib/data/placeholders';
	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import { coverSrcAtSize } from '#lib/data/artwork';
	import type { MusicCollection } from '#lib/types/music';

	type Props = {
		collections: readonly MusicCollection[];
		variant: 'mixes' | 'playlists';
		onSelect: (collectionId: string) => void;
		disabled?: boolean;
	};

	let { collections, variant, onSelect, disabled = false }: Props = $props();

	const title = $derived(variant === 'mixes' ? 'Made for you' : 'Return to your playlists');
	const subtitle = $derived(
		variant === 'mixes' ? 'A different mix every day.' : 'Rediscover your favorite playlists.'
	);
</script>

{#if collections.length > 0}
	<section class="shelf" data-variant={variant} aria-label={title}>
		<header>
			<h2>
				{title}
			</h2>
			<p>{subtitle}</p>
		</header>

		<div class="items">
			{#each collections as collection (collection.id)}
				<button
					type="button"
					class:musify-skeleton={isPlaceholder(collection.id)}
					inert={isPlaceholder(collection.id)}
					data-context-menu-kind={variant === 'playlists' ? 'playlist' : 'mix'}
					data-playlist-id={variant === 'playlists' ? collection.id : undefined}
					data-playlist-name={variant === 'playlists' ? collection.title : undefined}
					data-playlist-track-count={variant === 'playlists' ? collection.trackCount : undefined}
					data-playlist-owned={variant === 'playlists' ? 'true' : undefined}
					data-mix-id={variant === 'mixes' ? collection.id : undefined}
					data-mix-title={variant === 'mixes' ? collection.title : undefined}
					{disabled}
					onclick={() => onSelect(collection.id)}
					aria-label={collection.title}
				>
					<span class="cover" data-bone="shape" aria-hidden="true">
						<CoverImage src={coverSrcAtSize(collection.coverSrc, 'medium')} type="playlist" />
					</span>
					<span class="title" data-bone="text">{collection.title}</span>
					<span class="subtitle" data-bone="text">{collection.subtitle ?? ''}</span>
				</button>
			{/each}
		</div>
	</section>
{/if}

<style>
	.shelf {
		--musify-collection-shelf-card-flex-basis: 205px;
		--musify-collection-shelf-card-height: 258px;
		--musify-collection-shelf-card-min-height-compact: 250px;
		--musify-collection-playlist-card-height-compact: 218px;
		--musify-collection-shelf-card-radius: 15px;
		--musify-collection-cover-radius: 13px;
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-small);
	}

	.shelf[data-variant='playlists'] {
		gap: var(--musify-spacing-medium);
	}

	header {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
	}

	h2,
	p {
		margin: 0;
	}

	h2 {
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-heading-large);
		font-weight: var(--musify-font-weight-semi-bold);
		line-height: var(--musify-line-height-page-title);
		letter-spacing: var(--musify-letter-spacing-tight04);
	}

	[data-variant='playlists'] h2 {
		font-size: var(--musify-font-size-heading-medium);
		line-height: var(--musify-line-height-size28);
		letter-spacing: var(--musify-letter-spacing-tight02);
	}

	p {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-label);
		font-weight: var(--musify-font-weight-regular);
		line-height: normal;
	}

	.items {
		display: grid;
		grid-template-columns: repeat(
			auto-fill,
			minmax(var(--musify-collection-shelf-card-flex-basis), 1fr)
		);
		gap: var(--musify-spacing-medium) var(--musify-spacing-small);
	}

	button {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
		width: 100%;
		min-height: var(--musify-collection-shelf-card-height);
		padding: var(--musify-spacing-compact);
		padding-bottom: var(--musify-spacing-small);
		border: 0;
		border-radius: var(--musify-collection-shelf-card-radius);
		overflow: hidden;
		background: var(--musify-card-background, var(--musify-color-bg-surface));
		color: var(--musify-color-text-primary);
		font: inherit;
		text-align: left;
	}

	button:not(:disabled):focus-visible {
		background: var(--musify-color-bg-hover);
	}
	@media (hover: hover) and (pointer: fine) {
		button:not(:disabled):hover {
			background: var(--musify-color-bg-hover);
		}
	}

	.cover {
		flex: 0 0 auto;
		width: 100%;
		aspect-ratio: 1;
		border-radius: var(--musify-collection-cover-radius);
		overflow: hidden;
		background: var(--musify-color-bg-image-placeholder);
	}

	.title {
		flex: 0 0 auto;
		min-width: 0;
		max-width: 100%;
		font-size: var(--musify-font-size-navigation);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-size21);
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}

	.subtitle {
		flex: 0 0 auto;
		min-width: 0;
		width: 100%;
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-caption);
		font-weight: var(--musify-font-weight-regular);
		line-height: var(--musify-line-height-medium);
		overflow-wrap: anywhere;
	}

	@container application (max-width: 767px) {
		.items {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			column-gap: var(--musify-spacing-medium);
		}

		[data-variant='mixes'] button {
			min-height: var(--musify-collection-shelf-card-min-height-compact);
		}

		[data-variant='playlists'] button {
			min-height: var(--musify-collection-playlist-card-height-compact);
		}
	}
</style>
