<script lang="ts">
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
					<span class="cover" aria-hidden="true">
						<CoverImage src={coverSrcAtSize(collection.coverSrc, 'medium')} type="playlist" />
					</span>
					<span class="title">{collection.title}</span>
					<span class="subtitle">{collection.subtitle ?? ''}</span>
				</button>
			{/each}
		</div>
	</section>
{/if}

<style>
	.shelf {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-small);
		font-family: var(--musify-font-family-dm-sans), sans-serif;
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
		font-weight: 600;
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
		font-weight: 400;
		line-height: normal;
	}

	.items {
		display: flex;
		flex-wrap: wrap;
		gap: var(--musify-spacing-medium) var(--musify-spacing-small);
	}

	button {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		flex: 0 0 205px;
		gap: var(--musify-spacing-extra-small);
		height: 258px;
		padding: var(--musify-spacing-compact);
		padding-bottom: var(--musify-spacing-small);
		border: 0;
		border-radius: 15px;
		overflow: hidden;
		background: var(--musify-card-background, var(--musify-color-bg-surface));
		color: var(--musify-color-text-primary);
		font: inherit;
		text-align: left;
	}

	[data-variant='mixes'] button {
		height: auto;
		min-height: 258px;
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
		flex: 0 0 185px;
		width: 185px;
		border-radius: 13px;
		overflow: hidden;
		background: var(--musify-color-bg-image-placeholder);
	}

	.title {
		flex: 0 0 auto;
		min-width: 0;
		max-width: 100%;
		font-size: var(--musify-font-size-navigation);
		font-weight: 500;
		line-height: var(--musify-line-height-size21);
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}

	.subtitle {
		flex: 0 0 auto;
		min-width: 0;
		width: 183px;
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-caption);
		font-weight: 400;
		line-height: var(--musify-line-height-medium);
		overflow-wrap: anywhere;
	}

	@container application (max-width: 1024px) {
		[data-variant='mixes'] .items {
			column-gap: var(--musify-spacing-medium);
		}
	}

	@container application (max-width: 1024px) {
		.items {
			column-gap: var(--musify-spacing-medium);
		}

		button {
			flex-basis: calc((100% - var(--musify-spacing-medium)) / 2);
			width: calc((100% - var(--musify-spacing-medium)) / 2);
		}

		[data-variant='mixes'] button {
			height: auto;
			min-height: 250px;
		}

		[data-variant='playlists'] button {
			height: 218px;
		}

		.cover {
			flex: 0 0 auto;
			width: 100%;
			aspect-ratio: 1;
		}

		.subtitle {
			width: 100%;
		}
	}

	@container application (min-width: 768px) and (max-width: 1024px) {
		.items {
			display: grid;
			grid-template-columns: repeat(auto-fill, minmax(205px, 1fr));
			row-gap: var(--musify-spacing-medium);
		}
		button {
			width: 100%;
			flex: none;
			height: auto;
			min-height: 258px;
		}
		.cover {
			align-self: center;
			flex: 0 0 185px;
			width: 185px;
			height: 185px;
			aspect-ratio: auto;
		}
	}
</style>
