<script lang="ts">
	import AlbumGallery from '#lib/components/music/AlbumGallery.svelte';
	import PlaylistGallery from '#lib/components/music/PlaylistGallery.svelte';
	import SongResults from '#lib/components/music/SongResults.svelte';
	import UserResults from '#lib/components/music/UserResults.svelte';
	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import EmptyCover from '#lib/components/ui/EmptyCover.svelte';
	import Button from '#lib/components/ui/Button.svelte';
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
		onSelect
	}: {
		results: Results;
		theme: 'dark' | 'light';
		categoryHref: (category: string) => string;
		playbackUnavailable: boolean;
		onSelect: (id: string) => void;
	} = $props();

	function formatResultCount(count: number, singular: string) {
		return `${count} ${count === 1 ? singular : `${singular}s`}`;
	}
</script>

<div class="overview">
	{#if results.topResult}<section>
			<h3>Top result</h3>
			<div class="top-result">
				<span class="cover" aria-hidden="true"
					>{#if results.topResult.coverSrc}<CoverImage
							src={results.topResult.coverSrc}
						/>{:else}<EmptyCover type="song" />{/if}</span
				>
				<div class="top-details">
					<span class="type">SONG</span>
					<h4>{results.topResult.title}</h4>
					<p>{results.topResult.artist}</p>
				</div>
				<Button
					label="Play"
					size="medium"
					disabled={playbackUnavailable}
					onclick={() => onSelect(results.topResult!.id)}
				/>
			</div>
		</section>{/if}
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
		background: var(--musify-color-bg-surface);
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
	}
	p {
		margin: 0;
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-medium);
		line-height: var(--musify-line-height-size21);
	}
</style>
