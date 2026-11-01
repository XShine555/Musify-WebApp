<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';

	type Props = Omit<
		HTMLInputAttributes,
		'children' | 'type' | 'value' | 'min' | 'max' | 'step' | 'aria-label'
	> & {
		label: string;
		value?: number;
		min?: number;
		max?: number;
		step?: number;
		variant?: 'progress' | 'volume';
	};

	let {
		label,
		value = $bindable(0),
		min = 0,
		max = 100,
		step = 1,
		variant = 'progress',
		...attributes
	}: Props = $props();

	const fillPercentage = $derived(
		max > min ? Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100)) : 0
	);
</script>

<div data-variant={variant} style:--fill-percentage={`${fillPercentage}%`}>
	<span class="track" aria-hidden="true">
		<span class="fill"></span>
	</span>
	{#if variant === 'progress'}
		<span class="thumb" aria-hidden="true"></span>
	{/if}
	<input {...attributes} type="range" aria-label={label} {min} {max} {step} bind:value />
</div>

<style>
	div {
		position: relative;
		width: 100%;
		height: 12px;
	}

	.track {
		position: absolute;
		top: 4px;
		width: 100%;
		height: 4px;
		border-radius: var(--musify-spacing-minimal);
		background: var(--musify-color-border-subtle);
		pointer-events: none;
	}

	.fill {
		display: block;
		width: var(--fill-percentage);
		height: 100%;
		border-radius: inherit;
		background: var(--musify-color-accent-primary);
	}

	.thumb {
		position: absolute;
		left: clamp(6px, var(--fill-percentage), calc(100% - 6px));
		width: 12px;
		height: 12px;
		border-radius: var(--musify-radius-fully-rounded);
		background: var(--musify-color-accent-primary);
		transform: translateX(-50%);
		pointer-events: none;
	}

	div[data-variant='volume'] .fill {
		background: var(--musify-color-text-primary);
	}

	input {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		margin: 0;
		padding: 0;
		appearance: none;
		background: transparent;
	}

	input::-webkit-slider-runnable-track {
		height: 4px;
		background: transparent;
	}

	input::-webkit-slider-thumb {
		width: 12px;
		height: 12px;
		margin-top: -4px;
		appearance: none;
		background: transparent;
	}

	input::-moz-range-track {
		height: 4px;
		background: transparent;
	}

	input::-moz-range-thumb {
		width: 12px;
		height: 12px;
		border: 0;
		background: transparent;
	}
</style>
