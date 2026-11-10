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
	<span class="icon"><Icon {icon} width="24" height="24" aria-hidden="true" /></span>
	<span class="label">{label}</span>
</a>

<style>
	a {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-small);
		width: 100%;
		min-width: 0;
		min-height: 40px;
		padding: 6px var(--musify-spacing-medium);
		border-radius: var(--musify-radius-small);
		color: var(--musify-color-text-secondary);
		font-family: var(--musify-font-family-dm-sans), sans-serif;
		font-size: var(--musify-font-size-small);
		font-weight: 500;
		line-height: var(--musify-line-height-heading-small);
		letter-spacing: var(--musify-letter-spacing-normal);
		text-decoration: none;
	}

	a[aria-current='page'] {
		background: var(--musify-card-background, var(--musify-color-bg-raised));
	}

	a:not([aria-current='page']):not([aria-disabled='true']):hover {
		background: var(--musify-color-bg-hover);
	}

	.icon {
		display: flex;
		flex-shrink: 0;
		color: inherit;
	}

	.label {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
</style>
