<script lang="ts">
	import Icon from '@iconify/svelte';
	import playArrowIcon from '@iconify-icons/material-symbols/play-arrow';
	import AlbumGallery from '#lib/components/music/AlbumGallery.svelte';
	import PlaylistGallery from '#lib/components/music/PlaylistGallery.svelte';
	import SongResults from '#lib/components/music/SongResults.svelte';
	import UserResults from '#lib/components/music/UserResults.svelte';
	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import type { AlbumCard } from '#lib/data/albums';
	import type { PlaylistSummary } from '#lib/data/playlists';
	import type { CatalogTrack } from '#lib/types/music';

	type Results = {
		tracks: CatalogTrack[];
		trackCount: number;
		albums: AlbumCard[];
		albumCount: number;
		playlists: PlaylistSummary[];
		playlistCount: number;
		users: { id: string; name: string; subtitle: string }[];
		userCount: number;
		topResult: CatalogTrack | null;
	};
	let {
		results,
		theme,
		categoryHref,
		playbackUnavailable,
		onSelect,
		showAdditionalSections = true
	}: {
		results: Results;
		theme: 'dark' | 'light';
		categoryHref: (category: string) => string;
		playbackUnavailable: boolean;
		onSelect: (id: string) => void;
		showAdditionalSections?: boolean;
	} = $props();

	function formatResultCount(count: number, singular: string) {
		return `${count} ${count === 1 ? singular : `${singular}s`}`;
	}
</script>

<div class="overview">
	{#if results.topResult}<section>
			<h3>Top result</h3>
			<div class="top-result">
				<span class="cover" aria-hidden="true">
					<CoverImage src={results.topResult.coverSrc} />
				</span>
				<div class="top-details">
					<span class="type">SONG</span>
					<h4>{results.topResult.title}</h4>
					<p>{results.topResult.artist}</p>
				</div>
				<button
					class="play-control"
					type="button"
					aria-label={'Play ' + results.topResult.title}
					disabled={playbackUnavailable}
					onclick={() => {
						const topResult = results.topResult;
						if (topResult) onSelect(topResult.id);
					}}
				>
					<Icon icon={playArrowIcon} width="24" height="24" />
				</button>
			</div>
		</section>{/if}
	{#if showAdditionalSections}
		{#if results.trackCount > 0}
			<section class="result-section">
				<div class="section-heading">
					<div class="heading-copy">
						<h3>Songs</h3>
						<p class="result-count">
							{formatResultCount(results.trackCount + (results.topResult ? 1 : 0), 'song')}
						</p>
					</div>
					{#if results.trackCount > results.tracks.length}<a
							class="see-all"
							href={categoryHref('songs')}>See all</a
						>{/if}
				</div>
				<SongResults tracks={results.tracks} {playbackUnavailable} {onSelect} />
			</section>
		{/if}
		{#if results.albumCount > 0}
			<section class="result-section">
				<div class="section-heading">
					<div class="heading-copy">
						<h3>Albums</h3>
						<p class="result-count">{formatResultCount(results.albumCount, 'album')}</p>
					</div>
					{#if results.albumCount > results.albums.length}<a
							class="see-all"
							href={categoryHref('albums')}>See all</a
						>{/if}
				</div>
				<AlbumGallery albums={results.albums} />
			</section>
		{/if}
		{#if results.playlistCount > 0}
			<section class="result-section">
				<div class="section-heading">
					<div class="heading-copy">
						<h3>Playlists</h3>
						<p class="result-count">{formatResultCount(results.playlistCount, 'playlist')}</p>
					</div>
					{#if results.playlistCount > results.playlists.length}<a
							class="see-all"
							href={categoryHref('playlists')}>See all</a
						>{/if}
				</div>
				<PlaylistGallery playlists={results.playlists} {theme} ownerPrefix />
			</section>
		{/if}
		{#if results.userCount > 0}
			<section class="result-section">
				<div class="section-heading">
					<div class="heading-copy">
						<h3>Users</h3>
						<p class="result-count">{formatResultCount(results.userCount, 'user')}</p>
					</div>
					{#if results.userCount > results.users.length}<a
							class="see-all"
							href={categoryHref('users')}>See all</a
						>{/if}
				</div>
				<UserResults users={results.users} {theme} />
			</section>
		{/if}
	{/if}
</div>

<style>
	.overview {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-medium);
	}
	section {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-medium);
	}
	h3 {
		margin: 0;
		font-size: var(--musify-font-size-heading-medium);
		font-weight: 600;
		line-height: var(--musify-line-height-size28);
		letter-spacing: var(--musify-letter-spacing-tight02);
	}
	.result-section {
		position: relative;
	}
	.section-heading {
		position: relative;
		display: flex;
		min-height: 52px;
		align-items: center;
	}
	.heading-copy {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-extra-small);
	}
	.result-count {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
	}
	.see-all {
		position: absolute;
		top: 50%;
		right: 12px;
		transform: translateY(-50%);
		color: var(--musify-color-accent-primary);
		font-size: var(--musify-font-size-label);
		line-height: var(--musify-line-height-heading-small);
		font-weight: 500;
		text-decoration: none;
	}
	.top-result {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-large);
		height: 180px;
		padding: var(--musify-spacing-medium) var(--musify-spacing-extra-large)
			var(--musify-spacing-medium) var(--musify-spacing-medium);
		border-radius: var(--musify-radius-large);
		background: var(--musify-card-background, var(--musify-color-bg-surface));
	}
	.top-result:focus-within {
		background: var(--musify-color-bg-raised);
	}
	@media (hover: hover) and (pointer: fine) {
		.top-result:hover {
			background: var(--musify-color-bg-raised);
		}
	}
	.cover {
		display: block;
		flex: 0 0 140px;
		height: 140px;
		border-radius: var(--musify-radius-medium);
		background: var(--musify-color-bg-image-placeholder);
		overflow: hidden;
	}
	.top-details {
		display: flex;
		flex: 1;
		min-width: 0;
		flex-direction: column;
		gap: var(--musify-spacing-extra-extra-small);
	}
	.type {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-medium);
		font-weight: 500;
		line-height: var(--musify-line-height-size21);
	}
	h4 {
		margin: 0;
		font-size: var(--musify-font-size-page-title);
		font-weight: 600;
		line-height: 42px;
		text-align: left;
	}
	p {
		margin: 0;
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-medium);
		line-height: var(--musify-line-height-size21);
	}
	.play-control {
		position: relative;
		display: grid;
		flex: 0 0 56px;
		place-items: center;
		width: 56px;
		height: 56px;
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: transparent;
		color: var(--musify-color-text-on-accent);
		cursor: pointer;
	}
	.play-control::before {
		position: absolute;
		inset: 4px;
		border-radius: 50%;
		background: var(--musify-color-accent-primary);
		content: '';
	}
	.play-control :global(svg) {
		position: relative;
		z-index: 1;
	}
	@container application (max-width: 1024px) {
		.overview > section:not(.result-section) {
			gap: var(--musify-spacing-extra-small);
		}
		.top-result {
			height: 148px;
			padding: var(--musify-spacing-medium) var(--musify-spacing-extra-large)
				var(--musify-spacing-medium) var(--musify-spacing-medium);
			gap: 0;
			justify-content: space-between;
		}
		.cover {
			flex-basis: 100px;
			height: 100px;
		}
		.top-details {
			flex: 0 1 120px;
			min-height: 96px;
			justify-content: center;
		}
		.type {
			font-size: var(--musify-font-size-extra-small);
		}
		h4 {
			font-size: 28px;
			line-height: 34px;
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}
		.top-details p {
			font-size: var(--musify-font-size-small);
			line-height: var(--musify-line-height-heading-small);
		}
	}

	@container application (min-width: 396px) and (max-width: 1024px) {
		.top-result {
			justify-content: flex-start;
			gap: var(--musify-spacing-large);
		}
		.top-details {
			flex: 1 1 auto;
		}
	}
</style>
