<script lang="ts">
	import Icon from '@iconify/svelte';
	import type { IconifyIcon } from '@iconify/svelte';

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
			href={link.href}
			data-sveltekit-reload={link.href.startsWith('/auth/login') ? '' : undefined}
			aria-current={link.active ? 'page' : undefined}
		>
			<Icon icon={link.icon} width="24" height="24" aria-hidden="true" />
			<span>{link.label}</span>
		</a>
	{/each}
</nav>

<style>
	nav {
		box-sizing: border-box;
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		height: 80px;
		padding: 12px 0 16px;
		background: var(--musify-color-bg-surface);
	}

	@container application (max-width: 600px) {
		nav {
			height: 72px;
			padding-bottom: 12px;
		}
	}

	a {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8px;
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-extra-small);
		font-weight: 500;
		line-height: var(--musify-line-height-medium);
		text-decoration: none;
	}

	a[aria-current='page'] {
		color: var(--musify-color-text-primary);
	}
	a :global(svg) {
		color: var(--musify-color-icon-secondary);
	}
</style>
