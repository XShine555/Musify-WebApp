<script lang="ts">
	import type { HTMLButtonAttributes } from 'svelte/elements';

	type Props = Omit<HTMLButtonAttributes, 'children'> & {
		label: string;
		variant?: 'primary' | 'secondary';
		size?: 'default' | 'small' | 'medium' | 'large' | 'compact';
		surface?: 'raised' | 'elevated' | 'surface';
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
		box-sizing: border-box;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: var(--musify-spacing-extra-small);
		min-height: 40px;
		padding: var(--musify-spacing-compact) var(--musify-spacing-medium);
		border: 0;
		border-radius: var(--musify-radius-fully-rounded);
		background: var(--musify-color-accent-primary);
		color: var(--musify-color-text-on-accent);
		font-family: var(--musify-font-family-dm-sans), sans-serif;
		font-size: var(--musify-font-size-label);
		font-weight: 500;
		line-height: var(--musify-line-height-heading-small);
		letter-spacing: var(--musify-letter-spacing-normal);
	}
	button[data-variant='secondary'] {
		background: var(--musify-color-bg-raised);
		color: var(--musify-color-text-primary);
	}

	button[data-size='medium'] {
		min-height: 40px;
		padding: var(--musify-spacing-compact) var(--musify-spacing-medium);
		font-size: var(--musify-font-size-label);
		line-height: var(--musify-line-height-heading-small);
	}
	button[data-size='small'] {
		min-height: 40px;
		padding: var(--musify-spacing-compact) var(--musify-spacing-medium);
	}

	button[data-size='large'] {
		min-height: 44px;
		padding: var(--musify-spacing-small) var(--musify-spacing-large);
		font-size: var(--musify-font-size-navigation);
		line-height: var(--musify-line-height-large);
	}

	button[data-variant='secondary'][data-size='medium'] {
		border-radius: 10px;
		font-size: var(--musify-font-size-label);
	}

	button[data-variant='secondary'][data-surface='elevated'] {
		background: var(--musify-color-bg-elevated);
	}

	button[data-variant='secondary'][data-surface='surface'] {
		background: var(--musify-color-bg-surface);
	}

	button[data-tone='danger'] {
		color: #fa9e99;
	}

	:global([data-theme='light']) button[data-tone='danger'] {
		color: #b42318;
	}

	button[data-size='compact'] {
		min-height: 34px;
		padding: var(--musify-spacing-extra-small) var(--musify-spacing-medium);
		border-radius: 10px;
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-label);
		line-height: var(--musify-line-height-heading-small);
	}
</style>
