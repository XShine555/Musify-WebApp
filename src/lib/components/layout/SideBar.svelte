<script lang="ts">
	import type { IconifyIcon } from '@iconify/svelte';

	import NavigationItem from '#lib/components/layout/NavigationItem.svelte';
	import type { Playlist } from '#lib/data/playlists';
	import { themeHref } from '#lib/theme/navigation';
	import { resolveHref } from '#lib/utils/resolve-href.ts';

	type NavigationLink = {
		id: string;
		label: string;
		href: string;
		icon: IconifyIcon;
		activeIcon?: IconifyIcon;
		disabled?: boolean;
	};

	type Props = {
		activeHref: string;
		primaryLinks: readonly NavigationLink[];
		adminLinks?: readonly NavigationLink[];
		libraryLinks: readonly NavigationLink[];
		playlists: readonly Playlist[];
		theme: 'dark' | 'light';
		activePlaylistId?: string;
		navigationLabel?: string;
	};

	let {
		activeHref,
		primaryLinks,
		adminLinks = [],
		libraryLinks,
		playlists,
		theme,
		activePlaylistId,
		navigationLabel = 'Main navigation'
	}: Props = $props();
</script>

<aside>
	<div class="desktop">
		<nav aria-label={navigationLabel}>
			{#each primaryLinks as link (link.id)}
				<NavigationItem {...link} state={link.href === activeHref ? 'active' : 'default'} />
			{/each}
			{#if adminLinks.length}
				<hr />
				<div class="admin-links" role="group" aria-label="Administration">
					{#each adminLinks as link (link.id)}
						<NavigationItem {...link} state={link.href === activeHref ? 'active' : 'default'} />
					{/each}
				</div>
			{/if}
			{#if libraryLinks.length || playlists.length}
				<hr />
			{/if}
			{#each libraryLinks as link (link.id)}
				<NavigationItem {...link} state={link.href === activeHref ? 'active' : 'default'} />
			{/each}
			{#if playlists.length}
				<hr />
				<div class="playlist-list" role="group" aria-label="Your playlists">
					{#each playlists as playlist (playlist.id)}
						<a
							class="playlist-link"
							data-context-menu-kind="playlist"
							data-playlist-id={playlist.id}
							data-playlist-name={playlist.name}
							data-playlist-track-count={'trackCount' in playlist ? playlist.trackCount : undefined}
							data-playlist-owned="true"
							href={resolveHref(themeHref(`/playlists/${encodeURIComponent(playlist.id)}`, theme))}
							aria-current={activePlaylistId === playlist.id ? 'page' : undefined}
						>
							<span class="playlist-name">{playlist.name}</span>
						</a>
					{/each}
				</div>
			{/if}
		</nav>
	</div>
</aside>

<style>
	aside {
		box-sizing: border-box;
		height: 100%;
		min-height: 0;
		padding: var(--musify-spacing-large);
		overflow: auto;
		border-radius: var(--musify-radius-large);
		background: var(--musify-color-bg-surface);
		box-shadow: var(--musify-elevation-floating);
	}

	.desktop,
	nav {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
	}

	hr {
		width: 100%;
		height: 1px;
		margin: 0;
		border: 0;
		background: var(--musify-color-border-subtle);
	}

	.admin-links {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
		padding-block: 0;
	}

	.playlist-list {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-small);
		padding-block: 0;
	}

	.playlist-link {
		box-sizing: border-box;
		display: flex;
		min-width: 0;
		min-height: var(--musify-navigation-row-min-height);
		align-items: center;
		padding-inline: var(--musify-spacing-medium);
		padding-block: var(--musify-navigation-row-padding-block);
		border-radius: var(--musify-radius-small);
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-small);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-heading-small);
		text-decoration: none;
	}

	.playlist-link:hover {
		background: var(--musify-color-bg-hover);
	}

	.playlist-link[aria-current='page'] {
		background: var(--musify-color-bg-hover);
		color: var(--musify-color-accent-primary);
	}

	.playlist-name {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
</style>
