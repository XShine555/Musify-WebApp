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
		/** The value being chosen while the slider has not been released; `null` the rest of the time. */
		draftValue?: number | null;
		/** Distance of an arrow key press, when `step` is too fine for the keyboard. */
		keyboardStep?: number;
		/**
		 * Runs once per drag or key press with the chosen value, instead of on every movement. The
		 * slider keeps showing that value until the result settles.
		 */
		onCommit?: (value: number) => Promise<unknown>;
	};

	let {
		label,
		value = 0,
		min = 0,
		max = 100,
		step = 1,
		variant = 'progress',
		draftValue = $bindable(null),
		keyboardStep,
		onCommit,
		oninput,
		...attributes
	}: Props = $props();

	// Pointer travel that turns a press into a drag.
	const DRAG_THRESHOLD_PX = 3;
	const KEY_DIRECTIONS: Record<string, 1 | -1> = {
		ArrowRight: 1,
		ArrowUp: 1,
		ArrowLeft: -1,
		ArrowDown: -1
	};

	let pointerStartX = $state<number | null>(null);
	let isDragging = $state(false);
	let hasUncommittedDraft = false;
	// A commit that settles must not clear the draft of a later interaction.
	let interactionCount = 0;

	const shownValue = $derived(draftValue ?? value);

	function startPointerInteraction(event: PointerEvent) {
		pointerStartX = event.clientX;
		isDragging = false;
	}

	function movePointerInteraction(event: PointerEvent) {
		if (pointerStartX !== null && Math.abs(event.clientX - pointerStartX) > DRAG_THRESHOLD_PX) {
			isDragging = true;
		}
	}

	function endPointerInteraction() {
		pointerStartX = null;
		isDragging = false;
		void commitDraft();
	}

	function setDraft(nextValue: number) {
		interactionCount += 1;
		hasUncommittedDraft = true;
		draftValue = nextValue;
	}

	// Several events can end one interaction, and the browser skips `change` when a drag returns to
	// where it started, so each of them commits whatever is still waiting.
	async function commitDraft() {
		if (!onCommit || draftValue === null || !hasUncommittedDraft) {
			return;
		}

		const interaction = interactionCount;
		hasUncommittedDraft = false;

		try {
			await onCommit(draftValue);
		} finally {
			if (interaction === interactionCount) {
				draftValue = null;
			}
		}
	}

	function handleInput(event: Event & { currentTarget: EventTarget & HTMLInputElement }) {
		if (onCommit) {
			setDraft(event.currentTarget.valueAsNumber);
		}

		oninput?.(event);
	}

	function handleKeydown(event: KeyboardEvent) {
		const direction = KEY_DIRECTIONS[event.key];
		if (!onCommit || !keyboardStep || !direction) {
			return;
		}

		// Holding the key moves the draft; releasing it, or leaving the slider, commits it once.
		event.preventDefault();
		setDraft(Math.min(max, Math.max(min, shownValue + direction * keyboardStep)));
	}

	const fillPercentage = $derived(
		max > min ? Math.min(100, Math.max(0, ((shownValue - min) / (max - min)) * 100)) : 0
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
		value={shownValue}
		oninput={handleInput}
		onchange={() => void commitDraft()}
		onkeydown={handleKeydown}
		onkeyup={() => void commitDraft()}
		onblur={() => void commitDraft()}
		onpointerdown={startPointerInteraction}
		onpointermove={movePointerInteraction}
		onpointerup={endPointerInteraction}
		onpointercancel={endPointerInteraction}
		onlostpointercapture={endPointerInteraction}
	/>
</div>

<style>
	div {
		--musify-range-slider-height: 12px;
		--musify-range-slider-track-height: 4px;
		--musify-range-slider-track-inset: 4px;
		--musify-range-slider-thumb-size: 12px;
		--musify-range-slider-thumb-offset: -6px;
		--musify-range-slider-native-thumb-offset: -4px;
		position: relative;
		container-type: inline-size;
		width: 100%;
		height: var(--musify-range-slider-height);
	}

	.track {
		position: absolute;
		top: var(--musify-range-slider-track-inset);
		width: 100%;
		height: var(--musify-range-slider-track-height);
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
		left: var(--musify-range-slider-thumb-offset);
		display: block;
		width: var(--musify-range-slider-thumb-size);
		height: var(--musify-range-slider-thumb-size);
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

	/* Playback updates progress several times per second: slide a full-width fill on the compositor
	   instead of animating width, which would recalculate layout on every frame. The thumb hides
	   the clipped end. */
	div[data-variant='progress'] .track {
		overflow: hidden;
	}

	div[data-variant='progress'] .fill {
		width: 100%;
		transform: translate3d(calc(var(--fill-percentage) - 100%), 0, 0);
		will-change: transform;
	}

	@media (prefers-reduced-motion: no-preference) {
		div[data-variant='progress'] .fill {
			transition: transform 250ms linear;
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
		height: var(--musify-range-slider-track-height);
		background: transparent;
	}

	input::-webkit-slider-thumb {
		/* A zero-width native thumb maps the pointer to the full visual track. */
		width: 0;
		height: var(--musify-range-slider-thumb-size);
		margin-top: var(--musify-range-slider-native-thumb-offset);
		appearance: none;
		background: transparent;
	}

	input::-moz-range-track {
		height: var(--musify-range-slider-track-height);
		background: transparent;
	}

	input::-moz-range-thumb {
		width: 0;
		height: var(--musify-range-slider-thumb-size);
		border: 0;
		background: transparent;
	}
</style>
