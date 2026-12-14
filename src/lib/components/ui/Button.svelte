<script lang="ts">
	import type { HTMLButtonAttributes } from 'svelte/elements';

	type Props = Omit<HTMLButtonAttributes, 'children'> & {
		label: string;
		variant?: 'primary' | 'secondary';
		/** `medium` only rounds the secondary variant like `compact`; every other size has its own metrics. */
		size?: 'default' | 'medium' | 'large' | 'compact';
		surface?: 'raised' | 'on-raised' | 'surface';
		tone?: 'default' | 'danger';
	};

	let {
		label,
		variant = 'primary',
		size = 'default',
		surface = 'raised',
		tone = 'default',
		type = 'button',
		...attributes
	}: Props = $props();
</script>

<button
	{...attributes}
	{type}
	data-variant={variant}
	data-size={size}
	data-surface={surface}
	data-tone={tone}>{label}</button
>

<style>
	button {
		/* Per-size metrics. Each size overrides these; the base rule below reads them once. */
		--musify-button-size-min-height: var(--musify-button-height-default);
		--musify-button-size-padding-block: var(--musify-spacing-compact);
		--musify-button-size-padding-inline: var(--musify-spacing-medium);
		--musify-button-size-font-size: var(--musify-font-size-label);
		box-sizing: border-box;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: var(--musify-spacing-extra-small);
		flex: var(--musify-button-flex, 0 1 auto);
		width: var(--musify-button-width, auto);
		min-width: var(--musify-button-min-width, auto);
		min-height: var(--musify-button-min-height, var(--musify-button-size-min-height));
		height: var(--musify-button-height, auto);
		padding-block: var(--musify-button-padding-block, var(--musify-button-size-padding-block));
		padding-inline: var(--musify-button-padding-inline, var(--musify-button-size-padding-inline));
		border: 0;
		border-radius: var(--musify-radius-fully-rounded);
		background: var(--musify-color-accent-primary);
		color: var(--musify-color-text-on-accent);
		font-size: var(--musify-button-font-size, var(--musify-button-size-font-size));
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-heading-small);
		letter-spacing: var(--musify-letter-spacing-normal);
	}
	button[data-variant='secondary'] {
		background: var(--musify-color-bg-raised);
		color: var(--musify-color-text-primary);
	}

	button[data-size='large'] {
		--musify-button-size-min-height: var(--musify-button-height-large);
		--musify-button-size-padding-block: var(--musify-spacing-small);
		--musify-button-size-padding-inline: var(--musify-spacing-large);
		--musify-button-size-font-size: var(--musify-font-size-navigation);
		line-height: var(--musify-line-height-large);
	}

	button[data-variant='secondary'][data-size='medium'] {
		border-radius: var(--musify-button-radius-secondary);
	}

	button[data-variant='secondary'][data-surface='on-raised'] {
		background: var(--musify-color-bg-on-raised);
	}

	button[data-variant='secondary'][data-surface='surface'] {
		background: var(--musify-color-bg-surface);
	}

	button[data-tone='danger'] {
		color: var(--musify-color-status-error);
	}

	button[data-variant='primary'][data-tone='danger'] {
		background: var(--musify-color-status-error);
		color: var(--musify-color-text-on-accent);
	}

	button[data-size='compact'] {
		--musify-button-size-min-height: var(--musify-button-height-compact);
		--musify-button-size-padding-block: var(--musify-spacing-extra-small);
		border-radius: var(--musify-button-radius-secondary);
		color: var(--musify-color-text-secondary);
		line-height: var(--musify-line-height-heading-small);
	}
	@media (prefers-reduced-motion: no-preference) {
		button {
			transition-duration: var(--musify-motion-duration-base);
		}
	}

	button:not(:disabled):hover {
		filter: brightness(1.1);
	}

	button:not(:disabled):active {
		filter: brightness(0.96);
		transform: scale(0.97);
	}
</style>
