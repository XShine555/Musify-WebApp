<script lang="ts">
	import type { IconifyIcon } from '@iconify/svelte';

	import centeredSymbol from '#lib/assets/brand/symbol-centered.svg';
	import NavigationItem from '#lib/components/layout/NavigationItem.svelte';
	import type { Playlist } from '#lib/data/playlists';
	import { themeHref } from '#lib/theme/navigation';

	type NavigationLink = {
		id: string;
		label: string;
		href: string;
		icon: IconifyIcon;
		disabled?: boolean;
	};

	type Props = {
		activeHref: string;
		primaryLinks: readonly NavigationLink[];
		libraryLinks: readonly NavigationLink[];
		playlists: readonly Playlist[];
		theme: 'dark' | 'light';
		activePlaylistId?: string;
		navigationLabel?: string;
	};

	let {
		activeHref,
		primaryLinks,
		libraryLinks,
		playlists,
		theme,
		activePlaylistId,
		navigationLabel = 'Main navigation'
	}: Props = $props();
</script>

<aside>
	<div class="desktop">
		<a class="brand" href={themeHref('/', theme)} aria-label="Musify home">
			<img src={centeredSymbol} width="40" height="30" alt="" />
			<span>Musify</span>
		</a>

		<nav aria-label={navigationLabel}>
			{#each primaryLinks as link (link.id)}
				<NavigationItem {...link} state={link.href === activeHref ? 'active' : 'default'} />
			{/each}
			<hr />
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
							href={themeHref(`/playlists/${encodeURIComponent(playlist.id)}`, theme)}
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
		gap: var(--musify-spacing-small);
	}

	.brand {
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-small);
		padding-bottom: var(--musify-spacing-small);
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-heading-medium);
		font-weight: 600;
		line-height: 34px;
		letter-spacing: var(--musify-letter-spacing-normal);
		text-decoration: none;
	}

	.brand:focus-visible {
		border-radius: var(--musify-radius-small);
		outline: 2px solid var(--musify-color-accent-primary);
		outline-offset: 3px;
	}

	.brand img {
		display: block;
		flex-shrink: 0;
	}

	hr {
		width: 100%;
		height: 1px;
		margin: 0;
		border: 0;
		background: var(--musify-color-border-subtle);
	}

	.playlist-list {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
		padding-block: 0;
	}

	.playlist-link {
		box-sizing: border-box;
		display: flex;
		min-width: 0;
		min-height: 40px;
		align-items: center;
		padding-inline: var(--musify-spacing-medium);
		padding-block: 6px;
		border-radius: var(--musify-radius-small);
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-small);
		font-weight: 500;
		line-height: 18px;
		text-decoration: none;
	}

	.playlist-link:hover {
		background: var(--musify-color-bg-hover);
		color: var(--musify-color-text-primary);
	}

	.playlist-link[aria-current='page'] {
		background: var(--musify-color-bg-raised);
		color: var(--musify-color-text-secondary);
	}

	.playlist-name {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
</style>
