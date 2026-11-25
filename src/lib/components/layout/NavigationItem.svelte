<script lang="ts">
	import Icon from '@iconify/svelte';
	import type { IconifyIcon } from '@iconify/svelte';
	import type { HTMLAnchorAttributes } from 'svelte/elements';
	import { resolveHref } from '#lib/utils/resolve-href.ts';

	type Props = Omit<HTMLAnchorAttributes, 'children' | 'href' | 'aria-current'> & {
		label: string;
		href: string;
		icon: IconifyIcon;
		state?: 'active' | 'default';
		disabled?: boolean;
	};

	let { label, href, icon, state = 'default', disabled = false, ...attributes }: Props = $props();

	// Selecting the page that is already open would only replay its load and transition.
	function blockCurrentPage(event: MouseEvent) {
		const target = new URL(resolveHref(href), location.href);

		if (state === 'active' && target.pathname === location.pathname) {
			event.preventDefault();
		}
	}
</script>

<a
	{...attributes}
	onclick={blockCurrentPage}
	href={disabled ? undefined : resolveHref(href)}
	data-sveltekit-reload={href.startsWith('/auth/login') ? '' : undefined}
	aria-disabled={disabled || undefined}
	tabindex={disabled ? -1 : undefined}
	aria-current={state === 'active' ? 'page' : undefined}
>
	<span class="icon"><Icon {icon} aria-hidden="true" /></span>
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
		min-height: var(--musify-navigation-row-min-height);
		padding-block: var(--musify-navigation-row-padding-block);
		padding-inline: var(--musify-spacing-medium);
		border-radius: var(--musify-radius-small);
		color: var(--musify-color-text-secondary);
		font-family: var(--musify-font-family-dm-sans), sans-serif;
		font-size: var(--musify-font-size-small);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-heading-small);
		letter-spacing: var(--musify-letter-spacing-normal);
		text-decoration: none;
	}

	a[aria-current='page'] {
		background: var(--musify-color-bg-raised);
		color: var(--musify-color-accent-primary);
	}

	a:not([aria-current='page']):not([aria-disabled='true']):hover {
		background: var(--musify-color-bg-hover);
	}

	.icon {
		position: relative;
		display: block;
		flex: 0 0 var(--musify-icon-size-navigation);
		width: var(--musify-icon-size-navigation);
		height: var(--musify-icon-size-navigation);
		color: inherit;
	}

	.icon :global(svg) {
		width: var(--musify-icon-size-navigation);
		height: var(--musify-icon-size-navigation);
	}

	.label {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
</style>
