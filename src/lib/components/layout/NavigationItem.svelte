<script lang="ts">
	import Icon from '@iconify/svelte';
	import type { IconifyIcon } from '@iconify/svelte';
	import type { HTMLAnchorAttributes } from 'svelte/elements';
	import { resolveHref } from '#lib/utils/resolve-href.ts';

	type Props = Omit<HTMLAnchorAttributes, 'children' | 'href' | 'aria-current'> & {
		label: string;
		href: string;
		/** Rows without an icon show a cover, or its placeholder while there is none. */
		icon?: IconifyIcon;
		coverSrc?: string;
		state?: 'active' | 'current' | 'default';
		collapsed?: boolean;
	};

	let {
		label,
		href,
		icon,
		coverSrc,
		state = 'default',
		collapsed = false,
		...attributes
	}: Props = $props();

	// Selecting the page that is already open would only replay its load and transition.
	function blockCurrentPage(event: MouseEvent) {
		const target = new URL(resolveHref(href), location.href);

		if (state !== 'default' && target.pathname === location.pathname) {
			event.preventDefault();
		}
	}
</script>

<a
	{...attributes}
	class:active={state === 'active'}
	class:collapsed
	onclick={blockCurrentPage}
	href={resolveHref(href)}
	title={collapsed ? label : undefined}
	aria-current={state === 'default' ? undefined : 'page'}
>
	<span class="tile" class:cover={!icon}>
		{#if icon}
			<Icon {icon} aria-hidden="true" />
		{:else if coverSrc}
			<img src={coverSrc} alt="" loading="lazy" />
		{/if}
	</span>
	<span class="label">{label}</span>
</a>

<style>
	a {
		box-sizing: border-box;
		display: flex;
		flex-shrink: 0;
		align-items: center;
		gap: var(--musify-spacing-small);
		width: 100%;
		min-width: 0;
		height: var(--musify-navigation-row-height);
		padding-inline: var(--musify-spacing-extra-small);
		border-radius: var(--musify-radius-small);
		color: var(--musify-color-text-primary);
		font-family: var(--musify-font-family-dm-sans), sans-serif;
		line-height: normal;
		letter-spacing: var(--musify-letter-spacing-normal);
		text-decoration: none;
	}

	a:hover {
		background: var(--musify-color-bg-hover);
	}

	.tile {
		display: grid;
		flex: 0 0 var(--musify-navigation-tile-size);
		place-items: center;
		width: var(--musify-navigation-tile-size);
		height: var(--musify-navigation-tile-size);
		overflow: hidden;
		border-radius: var(--musify-radius-small);
		background: var(--musify-color-bg-raised);
		color: var(--musify-color-icon-primary);
	}

	.tile.cover {
		border-radius: var(--musify-navigation-cover-radius);
		background: var(--musify-color-bg-image-placeholder);
	}

	.tile :global(svg) {
		width: var(--musify-icon-size-navigation);
		height: var(--musify-icon-size-navigation);
	}

	img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.label {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: var(--musify-font-size-small);
		font-weight: var(--musify-font-weight-medium);
		transition:
			opacity var(--musify-motion-duration-slow) var(--musify-motion-ease-in-out),
			transform var(--musify-motion-duration-slow) var(--musify-motion-ease-in-out);
	}

	a.active .label {
		color: var(--musify-color-accent-primary);
	}

	a.active .tile {
		color: var(--musify-color-icon-accent);
	}

	/* The collapsed rail keeps the label for assistive technology and shows only the tile. */
	a.collapsed .label {
		opacity: 0;
		transform: translateX(calc(-1 * var(--musify-spacing-medium)));
		text-overflow: clip;
	}

	a:focus-visible {
		outline: var(--musify-focus-ring-width) solid var(--musify-color-accent-primary);
		outline-offset: calc(-1 * var(--musify-focus-ring-width));
	}

	@media (prefers-reduced-motion: reduce) {
		.label {
			transition: none;
		}
	}
</style>
