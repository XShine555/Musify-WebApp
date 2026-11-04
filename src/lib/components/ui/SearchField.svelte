<script lang="ts">
	import Icon from '@iconify/svelte';
	import type { IconifyIcon } from '@iconify/svelte';
	import type { HTMLInputAttributes } from 'svelte/elements';

	type Props = Omit<HTMLInputAttributes, 'children' | 'type' | 'value' | 'aria-label'> & {
		label: string;
		icon: IconifyIcon;
		value?: string;
		variant?: 'default' | 'table' | 'music';
	};

	let { label, icon, value = $bindable(''), variant = 'default', ...attributes }: Props = $props();
</script>

<label data-variant={variant}>
	<span class="icon"
		><Icon
			{icon}
			width={variant === 'table' ? 20 : 24}
			height={variant === 'table' ? 20 : 24}
			stroke-width="1.8"
			aria-hidden="true"
		/></span
	>
	<input {...attributes} type="search" aria-label={label} bind:value />
</label>

<style>
	label {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-small);
		width: 100%;
		height: 46px;
		padding: var(--musify-spacing-small) var(--musify-spacing-medium);
		border-radius: 23px;
		background: var(--musify-color-bg-surface);
	}

	.icon {
		display: flex;
		flex-shrink: 0;
		color: var(--musify-color-icon-secondary);
	}

	.icon :global(svg [stroke-width]) {
		stroke-width: 1.8px;
	}

	input {
		width: 100%;
		min-width: 0;
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--musify-color-text-primary);
		font-family: var(--musify-font-family-dm-sans), sans-serif;
		font-size: var(--musify-font-size-small);
		font-weight: 400;
		line-height: var(--musify-line-height-large);
		letter-spacing: var(--musify-letter-spacing-normal);
		text-align: left;
	}
	input[type='search']::-webkit-search-cancel-button,
	input[type='search']::-webkit-search-decoration,
	input[type='search']::-webkit-search-results-button,
	input[type='search']::-webkit-search-results-decoration {
		display: none;
		-webkit-appearance: none;
		appearance: none;
	}
	input[type='search']::-ms-clear,
	input[type='search']::-ms-reveal {
		display: none;
		width: 0;
		height: 0;
	}

	input::placeholder {
		color: var(--musify-color-text-secondary);
		opacity: 1;
	}

	label[data-variant='table'] {
		height: 44px;
		gap: var(--musify-spacing-extra-small);
		padding: var(--musify-spacing-compact) var(--musify-spacing-medium);
		border-radius: var(--musify-radius-small);
		background: var(--musify-color-bg-raised);
	}

	label[data-variant='table'] input {
		font-size: var(--musify-font-size-label);
		line-height: var(--musify-line-height-heading-small);
	}

	label[data-variant='music'] {
		height: 44px;
		border-radius: var(--musify-radius-small);
	}

	label[data-variant='music'] input {
		font-size: var(--musify-font-size-label);
		line-height: var(--musify-line-height-heading-small);
	}
</style>
