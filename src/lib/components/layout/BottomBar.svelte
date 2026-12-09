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
		unavailableReason?: string;
	};

	type Props = {
		links: readonly BottomLink[];
		navigationLabel?: string;
	};

	let { links, navigationLabel = 'Main navigation' }: Props = $props();
</script>

<nav aria-label={navigationLabel}>
	{#each links as link (link.id)}
		{#if link.unavailableReason}
			<span class="item" aria-disabled="true" title={link.unavailableReason}>
				<Icon icon={link.icon} aria-hidden="true" />
				<span>{link.label}</span>
			</span>
		{:else}
			<a
				class="item"
				href={resolveHref(link.href)}
				data-sveltekit-reload={link.href.startsWith('/auth/login') ? '' : undefined}
				aria-current={link.active ? 'page' : undefined}
			>
				<Icon icon={link.icon} aria-hidden="true" />
				<span>{link.label}</span>
			</a>
		{/if}
	{/each}
</nav>

<style>
	nav {
		box-sizing: border-box;
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: minmax(0, 1fr);
		height: var(--musify-shell-bottom-bar-height-tablet);
		padding: var(--musify-spacing-small) var(--musify-spacing-compact) var(--musify-spacing-medium);
		background: var(--musify-color-bg-surface);
	}

	@container application (max-width: 600px) {
		nav {
			height: var(--musify-shell-bottom-bar-height-compact);
			padding-bottom: var(--musify-spacing-small);
		}
	}

	.item {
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

	.item[aria-current='page'] {
		color: var(--musify-color-text-primary);
	}
	.item[aria-disabled='true'] {
		cursor: not-allowed;
	}
	.item :global(svg) {
		width: var(--musify-icon-size-navigation);
		height: var(--musify-icon-size-navigation);
		color: inherit;
	}
	.item[aria-current='page'] :global(svg) {
		color: var(--musify-color-accent-primary);
	}
</style>
