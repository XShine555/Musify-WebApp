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

	let pointerStartX = $state<number | null>(null);
	let isDragging = $state(false);

	function startPointerInteraction(event: PointerEvent) {
		pointerStartX = event.clientX;
		isDragging = false;
	}

	function movePointerInteraction(event: PointerEvent) {
		if (pointerStartX !== null && Math.abs(event.clientX - pointerStartX) > 3) {
			isDragging = true;
		}
	}

	function endPointerInteraction() {
		pointerStartX = null;
		isDragging = false;
	}

	const fillPercentage = $derived(
		max > min ? Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100)) : 0
	);
</script>

<div
	data-variant={variant}
	data-dragging={isDragging}
	style:--fill-percentage={`${fillPercentage}%`}
	style:--thumb-position={`${fillPercentage}cqw`}
>
	<span class="track" aria-hidden="true">
		<span class="fill"></span>
	</span>
	{#if variant === 'progress'}
		<span class="thumb" aria-hidden="true"></span>
	{/if}
	<input
		{...attributes}
		type="range"
		aria-label={label}
		{min}
		{max}
		{step}
		bind:value
		onpointerdown={startPointerInteraction}
		onpointermove={movePointerInteraction}
		onpointerup={endPointerInteraction}
		onpointercancel={endPointerInteraction}
		onlostpointercapture={endPointerInteraction}
	/>
</div>

<style>
	div {
		position: relative;
		container-type: inline-size;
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
		z-index: 1;
		top: 0;
		left: -6px;
		display: block;
		width: 12px;
		height: 12px;
		/* Move a composited layer so fractional positions do not repaint the circle. */
		transform: translate3d(var(--thumb-position), 0, 0);
		will-change: transform;
		pointer-events: none;
		border-radius: 50%;
		background: var(--musify-color-accent-primary);
	}

	div[data-variant='volume'] .fill {
		background: var(--musify-color-text-primary);
	}

	@media (prefers-reduced-motion: no-preference) {
		div[data-variant='progress'] .fill {
			transition: width 250ms linear;
		}

		div[data-variant='progress'] .thumb {
			transition: transform 250ms linear;
		}

		/* Animate clicks, but keep dragging directly aligned with the pointer. */
		div[data-variant='progress'][data-dragging='true'] .fill,
		div[data-variant='progress'][data-dragging='true'] .thumb {
			transition: none;
		}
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
		cursor: pointer;
	}

	input:disabled {
		cursor: default;
	}

	input::-webkit-slider-runnable-track {
		height: 4px;
		background: transparent;
	}

	input::-webkit-slider-thumb {
		/* A zero-width native thumb maps the pointer to the full visual track. */
		width: 0;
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
		width: 0;
		height: 12px;
		border: 0;
		background: transparent;
	}
</style>
