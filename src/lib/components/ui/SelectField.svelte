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
	<Icon icon={downIcon} width="14" height="14" aria-hidden="true" />
</label>

<style>
	label {
		position: relative;
		display: flex;
		width: 100%;
		height: 44px;
	}
	select {
		appearance: none;
		width: 100%;
		min-width: 0;
		padding: 0 44px 0 16px;
		border: 0;
		border-radius: var(--musify-radius-small);
		background: var(--musify-color-bg-raised);
		color: var(--musify-color-text-primary);
		font: inherit;
		font-size: var(--musify-font-size-small);
	}
	label :global(svg) {
		position: absolute;
		right: 16px;
		top: 50%;
		transform: translateY(-50%);
		display: block;
		width: 14px;
		height: 14px;
		color: var(--musify-color-icon-secondary);
		pointer-events: none;
	}
	select[data-tone='secondary'] {
		color: var(--musify-color-text-secondary);
	}
	select:focus-visible {
		outline: 2px solid var(--musify-color-accent-primary);
		outline-offset: 2px;
	}
</style>
