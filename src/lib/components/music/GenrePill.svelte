<script lang="ts">
	import Icon from '@iconify/svelte';
	import closeIcon from '@iconify-icons/ant-design/close-outlined';
	import { genreDisplayName } from '#lib/data/genre-display';

	let {
		label,
		href,
		onRemove,
		toneOverride,
		disabled = false
	}: {
		label: string;
		href?: string;
		onRemove?: () => void;
		toneOverride?: 'blue';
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
	<a class="genre-pill" data-tone={tone} {href}>{displayLabel}</a>
{:else}
	<span class="genre-pill" data-tone={tone}
		>{displayLabel}{#if onRemove}<button
				type="button"
				{disabled}
				aria-label={`Remove ${displayLabel} genre`}
				onclick={onRemove}><Icon icon={closeIcon} width="12" height="12" /></button
			>{/if}</span
	>
{/if}

<style>
	.genre-pill {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		padding: 6px var(--musify-spacing-small);
		gap: var(--musify-spacing-extra-small);
		border-radius: var(--musify-radius-small);
		background: var(--musify-color-genre-purple-background);
		color: var(--musify-color-genre-purple-text);
		font-size: var(--musify-font-size-label);
		font-weight: 400;
		line-height: var(--musify-line-height-heading-small);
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
