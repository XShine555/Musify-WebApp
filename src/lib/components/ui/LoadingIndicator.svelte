<script lang="ts">
	type Props = {
		label?: string;
	};

	let { label = 'Loading…' }: Props = $props();
</script>

<div class="loading" role="status">
	<svg class="spinner" viewBox="0 0 32 32" aria-hidden="true">
		<circle class="track" cx="16" cy="16" r="14.5" />
		<circle class="arc" cx="16" cy="16" r="14.5" />
	</svg>
	<span class="label">{label}</span>
</div>

<style>
	.loading {
		--musify-loading-spinner-size: 32px;
		--musify-loading-spinner-stroke-width: 3;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: var(--musify-spacing-small);
		padding: var(--musify-spacing-large);
		border-radius: var(--musify-radius-large);
		background: var(--musify-color-bg-surface);
	}

	.spinner {
		width: var(--musify-loading-spinner-size);
		height: var(--musify-loading-spinner-size);
		fill: none;
		stroke-width: var(--musify-loading-spinner-stroke-width);
		transform-origin: center;
	}

	.track {
		stroke: var(--musify-color-accent-primary);
		opacity: 0.22;
	}

	.arc {
		stroke: var(--musify-color-accent-primary);
		/* About a third of the circle (2 * PI * 14.5 = 91.1), starting at 12 o'clock. */
		stroke-dasharray: 29.2 62;
		transform: rotate(-90deg);
		transform-origin: center;
	}

	.label {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
	}

	@media (prefers-reduced-motion: no-preference) {
		.spinner {
			animation: loading-spin 0.9s linear infinite;
		}
	}

	@keyframes loading-spin {
		to {
			transform: rotate(360deg);
		}
	}
</style>
