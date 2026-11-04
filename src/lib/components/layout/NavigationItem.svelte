<script lang="ts">
	import Icon from '@iconify/svelte';
	import type { IconifyIcon } from '@iconify/svelte';
	import type { HTMLAnchorAttributes } from 'svelte/elements';

	type Props = Omit<HTMLAnchorAttributes, 'children' | 'href' | 'aria-current'> & {
		label: string;
		href: string;
		icon: IconifyIcon;
		state?: 'active' | 'default';
		disabled?: boolean;
	};

	let { label, href, icon, state = 'default', disabled = false, ...attributes }: Props = $props();
</script>

<a
	{...attributes}
	href={disabled ? undefined : href}
	aria-disabled={disabled || undefined}
	tabindex={disabled ? -1 : undefined}
	aria-current={state === 'active' ? 'page' : undefined}
>
	<span class="icon"
		><Icon {icon} width="24" height="24" stroke-width="1.8" aria-hidden="true" /></span
	>
	<span>{label}</span>
</a>

<style>
	a {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-small);
		width: 100%;
		min-height: 40px;
		padding: var(--musify-spacing-extra-small) var(--musify-spacing-medium);
		border-radius: var(--musify-radius-medium);
		color: var(--musify-color-text-secondary);
		font-family: var(--musify-font-family-dm-sans), sans-serif;
		font-size: var(--musify-font-size-small);
		font-weight: 500;
		line-height: var(--musify-line-height-large);
		letter-spacing: var(--musify-letter-spacing-normal);
		text-decoration: none;
	}

	a[aria-current='page'] {
		background: var(--musify-color-bg-hover);
		color: var(--musify-color-text-primary);
	}

	a:not([aria-current='page']):not([aria-disabled='true']):hover {
		background: var(--musify-color-bg-hover);
		color: var(--musify-color-text-primary);
	}

	.icon {
		display: flex;
		flex-shrink: 0;
		color: var(--musify-color-icon-secondary);
	}

	a[aria-current='page'] .icon {
		color: var(--musify-color-icon-secondary);
	}

	.icon :global(svg [stroke-width]) {
		stroke-width: 1.8px;
	}
</style>
