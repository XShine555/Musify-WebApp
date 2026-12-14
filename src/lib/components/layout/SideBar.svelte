<script lang="ts">
	import Icon from '@iconify/svelte';
	import panelCloseIcon from '@iconify-icons/material-symbols/left-panel-close-rounded';
	import panelOpenIcon from '@iconify-icons/material-symbols/left-panel-open-rounded';

	import { PLACEHOLDER_PLAYLISTS } from '#lib/data/placeholders';
	import NavigationItem from '#lib/components/layout/NavigationItem.svelte';
	import type { PlaylistSummary } from '#lib/data/playlists';
	import type { NavigationLink } from '#lib/layout/navigation';
	import { themeHref } from '#lib/theme/navigation';

	type Props = {
		title: string;
		navigationLabel: string;
		activeHref: string;
		links: readonly NavigationLink[];
		/** Listed below the links, after a divider. */
		secondaryLinks?: readonly NavigationLink[];
		playlists?: readonly PlaylistSummary[];
		playlistsPending?: boolean;
		/** Pinned to the bottom of the panel. */
		footerLink?: NavigationLink;
		theme: 'dark' | 'light';
		activePlaylistId?: string;
		collapsed: boolean;
		onToggle: () => void;
	};

	let {
		title,
		navigationLabel,
		activeHref,
		links,
		secondaryLinks = [],
		playlists = [],
		playlistsPending = false,
		footerLink,
		theme,
		activePlaylistId,
		collapsed,
		onToggle
	}: Props = $props();

	const toggleLabel = $derived(collapsed ? 'Expand sidebar' : 'Collapse sidebar');
</script>

{#snippet item(link: NavigationLink)}
	<NavigationItem
		label={link.label}
		href={link.href}
		icon={link.icon}
		state={link.href === activeHref ? 'active' : 'default'}
		{collapsed}
	/>
{/snippet}

<aside class:collapsed>
	<div class="header">
		<h2>{title}</h2>
		<button
			type="button"
			aria-label={toggleLabel}
			title={toggleLabel}
			aria-expanded={!collapsed}
			onclick={onToggle}
		>
			<Icon icon={collapsed ? panelOpenIcon : panelCloseIcon} aria-hidden="true" />
		</button>
	</div>

	<nav aria-label={navigationLabel}>
		{#each links as link (link.id)}
			{@render item(link)}
		{/each}

		{#if secondaryLinks.length || playlists.length || playlistsPending}
			<hr />
		{/if}
		{#each secondaryLinks as link (link.id)}
			{@render item(link)}
		{/each}

		{#if playlists.length || playlistsPending}
			<div
				class="playlist-list"
				class:musify-skeleton={playlistsPending}
				inert={playlistsPending}
				role="group"
				aria-label="Your playlists"
			>
				{#each playlistsPending ? PLACEHOLDER_PLAYLISTS.slice(0, 3) : playlists as playlist (playlist.id)}
					<NavigationItem
						label={playlist.name}
						href={themeHref(`/playlists/${encodeURIComponent(playlist.id)}`, theme)}
						coverSrc={playlist.coverSrc}
						state={activePlaylistId === playlist.id ? 'current' : 'default'}
						{collapsed}
						data-context-menu-kind="playlist"
						data-playlist-id={playlist.id}
						data-playlist-name={playlist.name}
						data-playlist-track-count={playlist.trackCount}
						data-playlist-owned="true"
					/>
				{/each}
			</div>
		{/if}

		{#if footerLink}
			<div class="footer">{@render item(footerLink)}</div>
		{/if}
	</nav>
</aside>

<style>
	aside {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
		height: 100%;
		min-height: 0;
		padding: var(--musify-spacing-compact);
		overflow: hidden auto;
		border-radius: var(--musify-radius-large);
		background: var(--musify-color-bg-surface);
		box-shadow: var(--musify-elevation-floating);
	}

	.header {
		display: flex;
		flex-shrink: 0;
		align-items: center;
		justify-content: space-between;
		gap: var(--musify-spacing-extra-small);
		height: var(--musify-sidebar-header-height);
		padding-inline: 6px 2px;
		transition:
			gap var(--musify-motion-duration-slow) var(--musify-motion-ease-in-out),
			padding var(--musify-motion-duration-slow) var(--musify-motion-ease-in-out);
	}

	/* The title shrinks away instead of leaving the layout, so the button travels with the edge of
	   the column and ends up aligned with the tiles. */
	.collapsed .header {
		gap: 0;
		padding-inline: var(--musify-spacing-extra-small);
	}

	h2 {
		flex: 1;
		min-width: 0;
		margin: 0;
		overflow: hidden;
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-medium);
		font-weight: var(--musify-font-weight-semi-bold);
		line-height: normal;
		text-overflow: ellipsis;
		white-space: nowrap;
		transition:
			opacity var(--musify-motion-duration-slow) var(--musify-motion-ease-in-out),
			transform var(--musify-motion-duration-slow) var(--musify-motion-ease-in-out),
			visibility var(--musify-motion-duration-slow);
	}

	.collapsed h2 {
		visibility: hidden;
		opacity: 0;
		transform: translateX(calc(-1 * var(--musify-spacing-medium)));
		text-overflow: clip;
	}

	button {
		display: grid;
		flex-shrink: 0;
		place-items: center;
		width: var(--musify-navigation-tile-size);
		height: var(--musify-navigation-tile-size);
		padding: 0;
		border: 0;
		border-radius: var(--musify-radius-small);
		background: var(--musify-color-bg-raised);
		color: var(--musify-color-icon-primary);
		cursor: pointer;
	}

	button:hover {
		background: var(--musify-color-bg-hover);
	}

	button :global(svg) {
		width: 22px;
		height: 22px;
	}

	nav {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
		min-height: 0;
	}

	hr {
		flex-shrink: 0;
		width: 100%;
		height: 1px;
		margin: 0;
		border: 0;
		background: var(--musify-color-border-subtle);
	}

	/* Only the playlists scroll, so the footer link stays in place. */
	.playlist-list {
		display: flex;
		flex: 0 1 auto;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
		min-height: var(--musify-navigation-row-height);
		overflow-y: auto;
	}

	.footer {
		flex-shrink: 0;
		margin-top: auto;
	}

	@media (prefers-reduced-motion: reduce) {
		.header,
		h2 {
			transition: none;
		}
	}
</style>
