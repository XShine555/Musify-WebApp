<script lang="ts">
	import Icon from '@iconify/svelte';
	import pauseRoundedIcon from '@iconify-icons/material-symbols/pause-rounded';
	import playArrowIcon from '@iconify-icons/material-symbols/play-arrow';

	import { isPlaceholder } from '#lib/data/placeholders';
	import AlbumGallery from '#lib/components/albums/AlbumGallery.svelte';
	import PlaylistGallery from '#lib/components/playlists/PlaylistGallery.svelte';
	import SongResults from '#lib/components/catalog/SongResults.svelte';
	import UserResults from '#lib/components/search/UserResults.svelte';
	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import type { AlbumSummary } from '#lib/data/albums';
	import type { PlaylistSummary } from '#lib/data/playlists';
	import type { CatalogTrack } from '#lib/types/music';
	import { resolveHref } from '#lib/utils/resolve-href';

	type Results = {
		tracks: CatalogTrack[];
		trackCount: number;
		albums: AlbumSummary[];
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
		isIllustrative = false,
		isTopResultPlaying = false,
		onSelect,
		onToggleTopResult,
		showAdditionalSections = true
	}: {
		results: Results;
		theme: 'dark' | 'light';
		categoryHref: (category: string) => string;
		playbackUnavailable: boolean;
		isIllustrative?: boolean;
		isTopResultPlaying?: boolean;
		onSelect: (id: string) => void;
		onToggleTopResult: () => void;
		showAdditionalSections?: boolean;
	} = $props();

	function formatResultCount(count: number, singular: string) {
		return `${count} ${count === 1 ? singular : `${singular}s`}`;
	}
</script>

<div
	class="overview"
	class:musify-skeleton={isPlaceholder(results.topResult?.id ?? '')}
	inert={isPlaceholder(results.topResult?.id ?? '')}
>
	{#if results.topResult}<section>
			<h3>Top result</h3>
			<div class="top-result">
				<span class="cover" data-bone="shape" aria-hidden="true">
					<CoverImage src={results.topResult.coverSrc} />
				</span>
				<div class="top-details">
					<span class="type" data-bone="text">SONG</span>
					<h4 data-bone="text">{results.topResult.title}</h4>
					<p data-bone="text">{results.topResult.artist}</p>
				</div>
				<button
					class="play-control"
					data-bone="shape"
					type="button"
					aria-label={(isTopResultPlaying ? 'Pause ' : 'Play ') + results.topResult.title}
					disabled={playbackUnavailable}
					onclick={onToggleTopResult}
				>
					<Icon class="play-icon" icon={isTopResultPlaying ? pauseRoundedIcon : playArrowIcon} />
				</button>
			</div>
		</section>{/if}
	{#if showAdditionalSections}
		{#if results.trackCount > 0}
			<section class="result-section">
				<div class="section-heading">
					<div class="heading-copy">
						<h3>Songs</h3>
						<p class="result-count" data-bone="text">
							{formatResultCount(results.trackCount + (results.topResult ? 1 : 0), 'song')}
						</p>
					</div>
					{#if results.trackCount > results.tracks.length}<a
							class="see-all"
							href={resolveHref(categoryHref('songs'))}>See all</a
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
						<p class="result-count" data-bone="text">
							{formatResultCount(results.albumCount, 'album')}
						</p>
					</div>
					{#if results.albumCount > results.albums.length}<a
							class="see-all"
							href={resolveHref(categoryHref('albums'))}>See all</a
						>{/if}
				</div>
				<AlbumGallery albums={results.albums} {isIllustrative} />
			</section>
		{/if}
		{#if results.playlistCount > 0}
			<section class="result-section">
				<div class="section-heading">
					<div class="heading-copy">
						<h3>Playlists</h3>
						<p class="result-count" data-bone="text">
							{formatResultCount(results.playlistCount, 'playlist')}
						</p>
					</div>
					{#if results.playlistCount > results.playlists.length}<a
							class="see-all"
							href={resolveHref(categoryHref('playlists'))}>See all</a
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
						<p class="result-count" data-bone="text">
							{formatResultCount(results.userCount, 'user')}
						</p>
					</div>
					{#if results.userCount > results.users.length}<a
							class="see-all"
							href={resolveHref(categoryHref('users'))}>See all</a
						>{/if}
				</div>
				<UserResults users={results.users} {theme} />
			</section>
		{/if}
	{/if}
</div>

<style>
	.overview {
		--musify-search-section-heading-min-height: 52px;
		--musify-search-overview-top-result-height: 180px;
		--musify-search-overview-cover-size: 140px;
		--musify-search-overview-title-line-height: 42px;
		--musify-search-overview-title-font-size: var(--musify-font-size-page-title);
		--musify-search-overview-play-control-size: 56px;
		--musify-search-overview-play-icon-size: 24px;
		--musify-search-overview-top-details-flex: 1;
		--musify-search-overview-top-details-min-height: auto;
		--musify-search-overview-top-result-gap: var(--musify-spacing-large);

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
		font-weight: var(--musify-font-weight-semi-bold);
		line-height: var(--musify-line-height-size28);
		letter-spacing: var(--musify-letter-spacing-tight02);
	}
	.result-section {
		position: relative;
	}
	.section-heading {
		position: relative;
		display: flex;
		min-height: var(--musify-search-section-heading-min-height);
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
		right: var(--musify-spacing-small);
		transform: translateY(-50%);
		color: var(--musify-color-accent-primary);
		font-size: var(--musify-font-size-label);
		line-height: var(--musify-line-height-heading-small);
		font-weight: var(--musify-font-weight-medium);
		text-decoration: none;
	}
	.top-result {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--musify-search-overview-top-result-gap);
		height: var(--musify-search-overview-top-result-height);
		padding: var(--musify-spacing-medium) var(--musify-spacing-extra-large)
			var(--musify-spacing-medium) var(--musify-spacing-medium);
		border-radius: var(--musify-radius-large);
		background: var(--musify-card-background, var(--musify-color-bg-surface));
	}
	.top-result:is(:focus-visible, :has(:focus-visible)) {
		background: var(--musify-color-bg-raised);
	}
	@media (hover: hover) and (pointer: fine) {
		.top-result:hover {
			background: var(--musify-color-bg-raised);
		}
	}
	.cover {
		display: block;
		flex: 0 0 var(--musify-search-overview-cover-size);
		height: var(--musify-search-overview-cover-size);
		border-radius: var(--musify-radius-medium);
		background: var(--musify-color-bg-image-placeholder);
		overflow: hidden;
	}
	.top-details {
		display: flex;
		flex: var(--musify-search-overview-top-details-flex);
		min-width: 0;
		min-height: var(--musify-search-overview-top-details-min-height);
		flex-direction: column;
		gap: var(--musify-spacing-extra-extra-small);
	}
	.type {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-medium);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-size21);
	}
	h4 {
		margin: 0;
		font-size: var(--musify-search-overview-title-font-size);
		font-weight: var(--musify-font-weight-semi-bold);
		line-height: var(--musify-search-overview-title-line-height);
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
		flex: 0 0 var(--musify-search-overview-play-control-size);
		place-items: center;
		width: var(--musify-search-overview-play-control-size);
		height: var(--musify-search-overview-play-control-size);
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: transparent;
		color: var(--musify-color-text-on-accent);
		cursor: pointer;
	}
	.play-control::before {
		position: absolute;
		inset: var(--musify-spacing-extra-extra-small);
		border-radius: 50%;
		background: var(--musify-color-accent-primary);
		content: '';
	}
	.play-control :global(.play-icon) {
		position: relative;
		z-index: 1;
		width: var(--musify-search-overview-play-icon-size);
		height: var(--musify-search-overview-play-icon-size);
	}
	@container application (max-width: 1024px) {
		.overview {
			--musify-search-overview-top-result-height: 148px;
			--musify-search-overview-cover-size: 100px;
			--musify-search-overview-title-line-height: 34px;
			--musify-search-overview-title-font-size: 28px;
			--musify-search-overview-top-details-flex: 0 1 120px;
			--musify-search-overview-top-details-min-height: 96px;
			--musify-search-overview-top-result-gap: 0px;
		}
		.overview > section:not(.result-section) {
			gap: var(--musify-spacing-extra-small);
		}
		.top-result {
			justify-content: space-between;
		}
		.top-details {
			justify-content: center;
		}
		.type {
			font-size: var(--musify-font-size-extra-small);
		}
		h4 {
			font-size: var(--musify-search-overview-title-font-size);
			line-height: var(--musify-search-overview-title-line-height);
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
		.overview {
			--musify-search-overview-top-details-flex: 1 1 auto;
			--musify-search-overview-top-result-gap: var(--musify-spacing-large);
		}
		.top-result {
			justify-content: flex-start;
		}
	}
</style>
