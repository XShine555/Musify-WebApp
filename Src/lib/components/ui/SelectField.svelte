<script lang="ts">
	import Icon from '@iconify/svelte';
	import downIcon from '@iconify-icons/ant-design/down-outlined';
	import type { HTMLSelectAttributes } from 'svelte/elements';
	import type { Snippet } from 'svelte';

	type Props = Omit<HTMLSelectAttributes, 'children' | 'value'> & {
		label: string;
		value?: string;
		tone?: 'primary' | 'secondary';
		children: Snippet;
	};
	let { label, value = $bindable(''), tone = 'primary', children, ...attributes }: Props = $props();
</script>

<label>
	<select {...attributes} aria-label={label} data-tone={tone} bind:value
		>{@render children()}</select
	>
	<Icon icon={downIcon} aria-hidden="true" />
</label>

<style>
	label {
		position: relative;
		display: flex;
		width: 100%;
		height: var(--musify-select-field-height-default);
	}
	select {
		appearance: none;
		width: 100%;
		min-width: 0;
		padding: 0 var(--musify-select-field-height-default) 0 var(--musify-spacing-medium);
		border: 0;
		border-radius: var(--musify-radius-small);
		background: var(--musify-color-bg-raised);
		color: var(--musify-color-text-primary);
		font: inherit;
		font-size: var(--musify-font-size-small);
	}
	label :global(svg) {
		position: absolute;
		right: var(--musify-spacing-medium);
		top: 50%;
		transform: translateY(-50%);
		display: block;
		width: var(--musify-icon-size-select-chevron);
		height: var(--musify-icon-size-select-chevron);
		color: var(--musify-color-icon-secondary);
		pointer-events: none;
	}
	select[data-tone='secondary'] {
		color: var(--musify-color-text-secondary);
	}
	select:focus-visible {
		outline: var(--musify-focus-ring-width) solid var(--musify-color-accent-primary);
		outline-offset: var(--musify-focus-ring-offset);
	}
</style>
