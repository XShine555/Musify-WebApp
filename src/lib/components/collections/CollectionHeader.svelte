<script lang="ts">
	import type { Snippet } from 'svelte';

	import CoverImage from '#lib/components/ui/CoverImage.svelte';

	type Props = {
		title: string;
		description?: string | null;
		titleContent?: Snippet;
		descriptionContent?: Snippet;
		showDescription?: boolean;
		coverSrc?: string;
		coverType?: 'playlist' | 'favorite';
		categoryLabel?: string;
		count: number;
		countUnit?: string;
		countUnitPlural?: string;
		durationSeconds: number;
		visibility: string;
		actions?: Snippet;
	};
	let {
		title,
		description,
		titleContent,
		descriptionContent,
		showDescription = true,
		coverSrc,
		coverType = 'playlist',
		categoryLabel = 'PLAYLIST',
		count,
		countUnit = 'song',
		countUnitPlural = 'songs',
		durationSeconds,
		visibility,
		actions
	}: Props = $props();
</script>

<header>
	<div class="cover">
		<CoverImage src={coverSrc} type={coverType} />
	</div>
	<div class="info">
		<p class="category">{categoryLabel}</p>
		<h1>
			{#if titleContent}{@render titleContent()}{:else}{title}{/if}
		</h1>
		{#if showDescription && descriptionContent}
			<div class="description">{@render descriptionContent()}</div>
		{:else if showDescription && description?.trim()}
			<p class="description">{description}</p>
		{/if}
		<div class="metadata">
			<span>{count} {count === 1 ? countUnit : countUnitPlural}</span><span
				>{Math.floor(durationSeconds / 60)} min {Math.floor(durationSeconds % 60)
					.toString()
					.padStart(2, '0')} s</span
			><span>{visibility}</span>
		</div>
	</div>
	{#if actions}<div class="actions">{@render actions()}</div>{/if}
</header>

<style>
	header {
		--musify-collection-header-min-height-default: 224px;
		--musify-collection-header-cover-size-default: 208px;
		--musify-collection-header-padding-block-default: 0px;
		--musify-collection-header-padding-inline-default: 0px;
		--musify-collection-header-description-max-width: 1000px;
		--musify-collection-header-actions-padding-block: 24px;
		--musify-collection-header-metadata-divider-width: 1px;

		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-extra-large);
		min-height: var(
			--musify-collection-header-min-height,
			var(--musify-collection-header-min-height-default)
		);
		padding-block: var(
			--musify-collection-header-padding-block,
			var(--musify-collection-header-padding-block-default)
		);
		padding-inline: var(
			--musify-collection-header-padding-inline,
			var(--musify-collection-header-padding-inline-default)
		);
		flex-shrink: 0;
	}
	.cover {
		position: relative;
		flex: 0 0
			var(--musify-collection-header-cover-size, var(--musify-collection-header-cover-size-default));
		width: var(
			--musify-collection-header-cover-size,
			var(--musify-collection-header-cover-size-default)
		);
		height: var(
			--musify-collection-header-cover-size,
			var(--musify-collection-header-cover-size-default)
		);
		border-radius: var(--musify-radius-large);
		overflow: hidden;
		background: var(--musify-color-bg-image-placeholder);
	}
	.info {
		display: flex;
		flex: 1;
		flex-direction: column;
		justify-content: center;
		gap: var(--musify-spacing-small);
		min-width: 0;
	}
	p,
	h1 {
		margin: 0;
	}
	.category {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-caption);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-medium);
		letter-spacing: var(--musify-letter-spacing-wide04);
	}
	h1 {
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-hero);
		font-weight: var(--musify-font-weight-semi-bold);
		line-height: var(--musify-line-height-size44);
		letter-spacing: var(--musify-letter-spacing-tight08);
	}
	.description {
		box-sizing: border-box;
		width: 100%;
		min-width: 0;
		max-width: var(--musify-collection-header-description-max-width);
		overflow-wrap: anywhere;
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-medium);
		line-height: var(--musify-line-height-metric);
	}
	.metadata {
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-large);
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-medium);
		line-height: var(--musify-line-height-metric);
	}
	.metadata span + span {
		padding-left: var(--musify-spacing-large);
		border-left: var(--musify-collection-header-metadata-divider-width) solid
			var(--musify-color-border-subtle);
	}
	.actions {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		align-self: stretch;
		padding-block: var(--musify-collection-header-actions-padding-block);
	}
	@container application (max-width: 1024px) {
		header {
			--musify-collection-header-min-height-default: 112px;
			--musify-collection-header-cover-size-default: 96px;
			--musify-collection-header-padding-block-default: var(--musify-spacing-extra-small);
			--musify-collection-header-padding-inline-default: var(--musify-spacing-extra-small);

			gap: var(--musify-spacing-medium);
		}
		.info {
			gap: var(--musify-spacing-extra-small);
		}
		h1 {
			font-size: var(--musify-font-size-heading-large);
			line-height: var(--musify-line-height-page-title);
		}
		.description {
			display: none;
		}
		.metadata {
			gap: 0;
			font-size: var(--musify-font-size-small);
			line-height: var(--musify-line-height-large);
		}
		.metadata span:nth-child(2) {
			display: none;
		}
		.metadata span + span {
			padding-left: 0;
			border: 0;
		}
		.metadata span:last-child::before {
			content: ' · ';
		}
	}
</style>
