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
		onEditCover?: () => void;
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
		onEditCover,
		actions
	}: Props = $props();
</script>

<header>
	<div class="cover">
		{#if onEditCover}
			<button
				class="cover-picker"
				type="button"
				aria-label="Change playlist cover"
				onclick={onEditCover}
			>
				<CoverImage src={coverSrc} type={coverType} />
				<span aria-hidden="true">Change cover</span>
			</button>
		{:else}
			<CoverImage src={coverSrc} type={coverType} />
		{/if}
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
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-extra-large);
		min-height: 224px;
		flex-shrink: 0;
	}
	.cover {
		position: relative;
		flex: 0 0 208px;
		width: 208px;
		height: 208px;
		border-radius: var(--musify-radius-large);
		overflow: hidden;
		background: var(--musify-color-bg-image-placeholder);
	}
	.cover-picker {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: end center;
		width: 100%;
		padding: 12px;
		border: 0;
		background: transparent;
		cursor: pointer;
	}
	.cover-picker span {
		padding: 5px 9px;
		border-radius: var(--musify-radius-small);
		background: var(--musify-color-bg-raised);
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-caption);
		opacity: 0;
		transition: opacity 120ms ease;
	}
	.cover-picker:hover span,
	.cover-picker:focus-visible span {
		opacity: 1;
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
		font-weight: 500;
		line-height: var(--musify-line-height-medium);
		letter-spacing: var(--musify-letter-spacing-wide04);
	}
	h1 {
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-hero);
		font-weight: 600;
		line-height: var(--musify-line-height-size44);
		letter-spacing: var(--musify-letter-spacing-tight08);
	}
	.description {
		box-sizing: border-box;
		width: 100%;
		min-width: 0;
		max-width: 1000px;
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
		border-left: 1px solid var(--musify-color-border-subtle);
	}
	.actions {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		align-self: stretch;
		padding-block: 24px;
	}
	@container application (max-width: 1024px) {
		header {
			min-height: 112px;
			gap: var(--musify-spacing-medium);
		}
		.cover {
			flex-basis: 96px;
			width: 96px;
			height: 96px;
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
