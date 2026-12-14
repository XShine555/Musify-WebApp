<script lang="ts">
	import Icon from '@iconify/svelte';
	import type { IconifyIcon } from '@iconify/svelte';
	import type { HTMLInputAttributes } from 'svelte/elements';

	type Props = Omit<HTMLInputAttributes, 'children' | 'type' | 'value' | 'aria-label' | 'style'> & {
		label: string;
		icon: IconifyIcon;
		value?: string;
		variant?: 'default' | 'table' | 'music';
		style?: string;
		/** `small` sets the input text to the body-small size used beside collection controls. */
		textSize?: 'default' | 'small';
	};

	let {
		label,
		icon,
		value = $bindable(''),
		variant = 'default',
		style,
		textSize = 'default',
		...attributes
	}: Props = $props();
</script>

<label data-variant={variant} data-text-size={textSize} {style}>
	<span class="icon"><Icon {icon} aria-hidden="true" /></span>
	<input {...attributes} type="search" aria-label={label} bind:value />
</label>

<style>
	label {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		width: 100%;
		height: var(--musify-search-field-height, var(--musify-search-field-height-default));
		gap: var(--musify-search-field-gap, var(--musify-spacing-small));
		padding-block: var(--musify-search-field-padding-block, var(--musify-spacing-small));
		padding-inline: var(--musify-search-field-padding-inline, var(--musify-spacing-medium));
		border-radius: var(
			--musify-search-field-border-radius,
			var(--musify-search-field-radius-default)
		);
		background: var(
			--musify-search-field-background,
			var(--musify-control-background, var(--musify-color-bg-surface))
		);
	}

	.icon {
		display: flex;
		flex-shrink: 0;
		color: var(--musify-color-icon-secondary);
	}
	.icon :global(svg) {
		width: var(--musify-search-field-icon-size, var(--musify-icon-size-default));
		height: var(--musify-search-field-icon-size, var(--musify-icon-size-default));
	}

	input {
		width: 100%;
		min-width: 0;
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--musify-color-text-primary);
		font-weight: var(--musify-font-weight-regular);
		font-size: var(--musify-search-field-font-size, var(--musify-font-size-small));
		line-height: var(--musify-search-field-line-height, var(--musify-line-height-large));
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
		--musify-search-field-icon-size: var(--musify-icon-size-search-table);
		height: var(--musify-search-field-height, var(--musify-search-field-height-compact));
		gap: var(--musify-search-field-gap, var(--musify-spacing-extra-small));
		padding-block: var(--musify-search-field-padding-block, var(--musify-spacing-compact));
		padding-inline: var(--musify-search-field-padding-inline, var(--musify-spacing-medium));
		border-radius: var(--musify-search-field-border-radius, var(--musify-radius-small));
		background: var(--musify-search-field-background, var(--musify-color-bg-raised));
	}

	label[data-variant='table'] input {
		font-size: var(--musify-search-field-font-size, var(--musify-font-size-label));
		line-height: var(--musify-search-field-line-height, var(--musify-line-height-heading-small));
	}

	label[data-variant='music'] {
		height: var(--musify-search-field-height, var(--musify-search-field-height-compact));
		border-radius: var(--musify-search-field-border-radius, var(--musify-radius-small));
	}

	label[data-text-size='small'] input {
		--musify-search-field-font-size: var(--musify-font-size-small);
		--musify-search-field-line-height: var(--musify-line-height-large);
	}

	label[data-variant='music'] input {
		font-size: var(--musify-search-field-font-size, var(--musify-font-size-label));
		line-height: var(--musify-search-field-line-height, var(--musify-line-height-heading-small));
	}
</style>
