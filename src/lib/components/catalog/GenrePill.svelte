<script lang="ts">
	import Icon from '@iconify/svelte';
	import closeIcon from '@iconify-icons/material-symbols/close';

	import { genreDisplayName } from '#lib/data/genre-display';
	import { resolveHref } from '#lib/utils/resolve-href.ts';

	let {
		label,
		href,
		onRemove,
		removeLabel,
		toneOverride,
		variant = 'default',
		disabled = false
	}: {
		label: string;
		href?: string;
		onRemove?: () => void;
		removeLabel?: string;
		toneOverride?: 'blue';
		variant?: 'default' | 'neutral' | 'neutral-rounded';
		disabled?: boolean;
	} = $props();
	const displayLabel = $derived(genreDisplayName(label));
	type GenreTone =
		'purple' | 'mint' | 'pink' | 'red' | 'blue' | 'amber' | 'teal' | 'orange' | 'green' | 'yellow';
	const colors: Record<string, GenreTone> = {
		indie: 'purple',
		lofi: 'teal',
		synthpop: 'orange',
		trance: 'green',
		ambient: 'mint',
		reggae: 'green',
		afrobeat: 'yellow',
		pop: 'pink',
		dreampop: 'teal',
		rnb: 'orange',
		rb: 'orange',
		soul: 'yellow',
		disco: 'purple',
		kpop: 'mint',
		rock: 'red',
		alternativerock: 'orange',
		alternative: 'orange',
		latinurban: 'pink',
		metal: 'purple',
		punk: 'yellow',
		reggaeton: 'pink',
		latin: 'pink',
		electronic: 'blue',
		house: 'teal',
		blues: 'blue',
		techno: 'green',
		drumandbass: 'orange',
		drumbass: 'orange',
		dubstep: 'purple',
		jazz: 'amber',
		hiphop: 'yellow',
		classical: 'amber',
		funk: 'pink',
		folk: 'mint',
		country: 'yellow'
	};
	const tone = $derived(
		toneOverride ?? colors[label.toLowerCase().replace(/[^a-z]/g, '')] ?? 'purple'
	);
</script>

{#if href}
	<a class="genre-pill" data-tone={tone} data-variant={variant} href={resolveHref(href)}
		>{displayLabel}</a
	>
{:else}
	<span class="genre-pill" data-tone={tone} data-variant={variant}
		>{displayLabel}{#if onRemove}<button
				type="button"
				{disabled}
				aria-label={removeLabel ?? `Remove ${displayLabel} genre`}
				onclick={onRemove}><Icon icon={closeIcon} class="remove-icon" aria-hidden="true" /></button
			>{/if}</span
	>
{/if}

<style>
	.genre-pill {
		--musify-genre-pill-padding-block-default: 6px;

		box-sizing: var(--musify-genre-pill-box-sizing, content-box);
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-width: var(--musify-genre-pill-min-width, auto);
		height: var(--musify-genre-pill-height, auto);
		padding: var(--musify-genre-pill-padding-block, var(--musify-genre-pill-padding-block-default))
			var(--musify-genre-pill-padding-inline, var(--musify-spacing-small));
		gap: var(--musify-genre-pill-gap, var(--musify-spacing-extra-small));
		border-radius: var(--musify-genre-pill-border-radius, var(--musify-radius-small));
		background: var(--musify-color-genre-purple-background);
		color: var(--musify-color-genre-purple-text);
		font-size: var(--musify-genre-pill-font-size, var(--musify-font-size-label));
		font-weight: var(--musify-genre-pill-font-weight, 400);
		line-height: var(--musify-genre-pill-line-height, var(--musify-line-height-heading-small));
		max-width: var(--musify-genre-pill-max-width, none);
		overflow: var(--musify-genre-pill-overflow, visible);
		text-overflow: var(--musify-genre-pill-text-overflow, clip);
		text-decoration: none;
		white-space: nowrap;
	}
	.genre-pill[data-tone='mint'] {
		background: var(--musify-color-genre-mint-background);
		color: var(--musify-color-genre-mint-text);
	}
	.genre-pill[data-tone='pink'] {
		background: var(--musify-color-genre-pink-background);
		color: var(--musify-color-genre-pink-text);
	}
	.genre-pill[data-tone='red'] {
		background: var(--musify-color-genre-red-background);
		color: var(--musify-color-genre-red-text);
	}
	.genre-pill[data-tone='blue'] {
		background: var(--musify-color-genre-blue-background);
		color: var(--musify-color-genre-blue-text);
	}
	.genre-pill[data-tone='amber'] {
		background: var(--musify-color-genre-amber-background);
		color: var(--musify-color-genre-amber-text);
	}
	.genre-pill[data-tone='teal'] {
		background: var(--musify-color-genre-teal-background);
		color: var(--musify-color-genre-teal-text);
	}
	.genre-pill[data-tone='orange'] {
		background: var(--musify-color-genre-orange-background);
		color: var(--musify-color-genre-orange-text);
	}
	.genre-pill[data-tone='green'] {
		background: var(--musify-color-genre-green-background);
		color: var(--musify-color-genre-green-text);
	}
	.genre-pill[data-tone='yellow'] {
		background: var(--musify-color-genre-yellow-background);
		color: var(--musify-color-genre-yellow-text);
	}

	.genre-pill[data-variant='neutral'],
	.genre-pill[data-variant='neutral-rounded'] {
		padding-right: var(--musify-genre-pill-neutral-padding-right, var(--musify-spacing-compact));
		background: var(--musify-genre-pill-neutral-background, var(--musify-color-bg-raised));
		color: var(--musify-genre-pill-neutral-text-color, var(--musify-color-text-secondary));
	}

	.genre-pill[data-variant='neutral-rounded'] {
		border-radius: var(
			--musify-genre-pill-neutral-rounded-border-radius,
			var(--musify-radius-fully-rounded)
		);
	}
	.genre-pill[data-variant='neutral'] {
		--musify-genre-pill-remove-icon-size: 12px;
	}
	.genre-pill[data-variant='neutral-rounded'] {
		--musify-genre-pill-remove-icon-size: 10px;
	}
	.genre-pill[data-variant='neutral']:is(:hover, :focus-visible),
	.genre-pill[data-variant='neutral-rounded']:is(:hover, :focus-visible) {
		background: var(--musify-genre-pill-neutral-hover-background, var(--musify-color-bg-hover));
	}
	.genre-pill :global(.remove-icon) {
		width: var(--musify-genre-pill-remove-icon-size, 12px);
		height: var(--musify-genre-pill-remove-icon-size, 12px);
	}
	button {
		display: inline-flex;
		align-items: center;
		padding: 0;
		border: 0;
		background: transparent;
		color: inherit;
		cursor: pointer;
	}
</style>
