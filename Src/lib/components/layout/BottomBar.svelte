<script lang="ts">
	import Icon from '@iconify/svelte';
	import type { IconifyIcon } from '@iconify/svelte';
	import { resolveHref } from '#lib/utils/resolve-href.ts';

	type BottomLink = {
		id: string;
		label: string;
		href: string;
		icon: IconifyIcon;
		active?: boolean;
	};

	type Props = {
		links: readonly BottomLink[];
		navigationLabel?: string;
	};

	let { links, navigationLabel = 'Main navigation' }: Props = $props();
</script>

<nav aria-label={navigationLabel}>
	{#each links as link (link.id)}
		<a
			href={resolveHref(link.href)}
			data-sveltekit-reload={link.href.startsWith('/auth/login') ? '' : undefined}
			aria-current={link.active ? 'page' : undefined}
		>
			<Icon icon={link.icon} aria-hidden="true" />
			<span>{link.label}</span>
		</a>
	{/each}
</nav>

<style>
	nav {
		box-sizing: border-box;
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		height: var(--musify-shell-bottom-bar-height-tablet);
		padding: var(--musify-spacing-small) 0 var(--musify-spacing-medium);
		background: var(--musify-color-bg-surface);
	}

	@container application (max-width: 600px) {
		nav {
			height: var(--musify-shell-bottom-bar-height-compact);
			padding-bottom: var(--musify-spacing-small);
		}
	}

	a {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--musify-spacing-extra-small);
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-extra-small);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-medium);
		text-decoration: none;
	}

	a[aria-current='page'] {
		color: var(--musify-color-text-primary);
	}
	a :global(svg) {
		width: var(--musify-icon-size-navigation);
		height: var(--musify-icon-size-navigation);
		color: var(--musify-color-icon-secondary);
	}
</style>
