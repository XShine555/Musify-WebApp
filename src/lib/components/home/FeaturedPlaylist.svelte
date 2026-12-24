<script lang="ts">
	import { getContext } from 'svelte';
	import playIcon from '@iconify-icons/material-symbols/play-arrow';

	import TrackIdentity from '#lib/components/catalog/TrackIdentity.svelte';
	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import IconButton from '#lib/components/ui/IconButton.svelte';
	import { MUSIC_MENU_CONTEXT, type MusicMenu } from '#lib/collections/music-menu.svelte.ts';
	import { formatCollectionDuration, formatSongCount, formatTrackDuration } from '#lib/data/tracks';
	import { PLAYBACK_CONTEXT, type PlaybackSession } from '#lib/player/session.svelte.ts';
	import type { FeaturedPlaylist } from '#lib/types/music';
	import { resolveHref } from '#lib/utils/resolve-href';

	let { playlist }: { playlist: FeaturedPlaylist } = $props();

	const musicMenu = getContext<MusicMenu>(MUSIC_MENU_CONTEXT);
	const playback = getContext<PlaybackSession>(PLAYBACK_CONTEXT);

	function playSong(index: number) {
		playback.playFrom(
			{ type: 'Playlist', id: playlist.id },
			{ tracks: playlist.mostPlayedTracks, index, isFiltered: false }
		);
	}
</script>

<section class="featured" aria-label="Featured playlist">
	<div class="overview">
		<div class="information">
			<div class="cover" aria-hidden="true">
				<CoverImage src={playlist.coverSrc} type="playlist" />
			</div>

			<div class="description">
				<p class="label">FEATURED PLAYLIST</p>
				<h2>
					<a href={resolveHref(`/playlists/${encodeURIComponent(playlist.id)}`)}>{playlist.name}</a>
				</h2>
				<p class="metadata">
					{playlist.ownerName} · {formatSongCount(playlist.trackCount)} · {formatCollectionDuration(
						playlist.durationSeconds
					)}
				</p>
				{#if playlist.description?.trim()}<p class="summary">{playlist.description}</p>{/if}
			</div>
		</div>

		{#if playlist.trackCount > 0}
			<IconButton
				label={`Play ${playlist.name}`}
				icon={playIcon}
				variant="play"
				onclick={() => playback.playPlaylist(playlist.id)}
			/>
		{/if}
	</div>

	{#if playlist.mostPlayedTracks.length > 0}
		<div class="most-played">
			<h3>Most played in this playlist</h3>
			<ol>
				{#each playlist.mostPlayedTracks as track, index (track.id)}
					<li>
						<button
							type="button"
							aria-label={`Play ${track.title} by ${track.artist}`}
							onclick={() => playSong(index)}
							{@attach musicMenu.opens(() => ({ kind: 'track', track }))}
						>
							<TrackIdentity {track} coverSize="small" />
							<span class="duration">{formatTrackDuration(track.durationSeconds)}</span>
						</button>
					</li>
				{/each}
			</ol>
		</div>
	{/if}
</section>

<style>
	.featured {
		--musify-featured-playlist-cover-size: 220px;
		--musify-featured-playlist-cover-size-compact: 185px;
		--musify-featured-playlist-cover-radius: 13px;
		--musify-featured-playlist-summary-width: 280px;
		--musify-featured-playlist-track-row-height: 66px;
		--musify-track-identity-cover-size: 42px;
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-extra-large);
		padding: var(--musify-spacing-extra-large);
		border-radius: var(--musify-radius-large);
		background: var(--musify-card-background, var(--musify-color-bg-surface));
		color: var(--musify-color-text-primary);
		font-family: var(--musify-font-family-dm-sans), sans-serif;
	}

	.overview,
	.most-played {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: var(--musify-spacing-medium);
		min-width: 0;
	}

	.overview,
	.information,
	.description {
		align-items: center;
	}

	.information {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-medium);
		width: 100%;
	}

	.cover {
		width: var(--musify-featured-playlist-cover-size);
		height: var(--musify-featured-playlist-cover-size);
		border-radius: var(--musify-featured-playlist-cover-radius);
		overflow: hidden;
		background: var(--musify-color-bg-image-placeholder);
	}

	.description {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
		width: 100%;
		text-align: center;
	}

	h2,
	h3,
	p,
	ol {
		margin: 0;
	}

	h2 {
		font-size: var(--musify-font-size-heading-medium);
		font-weight: var(--musify-font-weight-semi-bold);
		line-height: var(--musify-line-height-size28);
		letter-spacing: var(--musify-letter-spacing-tight02);
	}

	.label,
	.metadata {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-caption);
		font-weight: var(--musify-font-weight-regular);
		line-height: var(--musify-line-height-medium);
	}

	.summary {
		width: var(--musify-featured-playlist-summary-width);
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-label);
		font-weight: var(--musify-font-weight-regular);
		line-height: normal;
		text-wrap: balance;
	}

	h2 a {
		color: inherit;
		text-decoration: none;
	}
	h2 a:hover {
		text-decoration: underline;
	}

	h3 {
		font-size: var(--musify-font-size-label);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-heading-small);
	}

	ol {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
		padding: 0;
		list-style: none;
	}

	li button {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-small);
		width: 100%;
		height: var(--musify-featured-playlist-track-row-height);
		padding: var(--musify-spacing-small);
		border: 0;
		border-radius: var(--musify-radius-small);
		background: var(--musify-color-bg-raised);
		color: inherit;
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	li button:hover {
		background: var(--musify-color-bg-hover);
	}

	.duration {
		margin-left: auto;
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-label);
		font-weight: var(--musify-font-weight-regular);
		line-height: var(--musify-line-height-heading-small);
	}

	@container application (max-width: 1024px) {
		.cover {
			width: var(--musify-featured-playlist-cover-size-compact);
			height: var(--musify-featured-playlist-cover-size-compact);
		}
	}

	@container application (max-width: 800px) {
		.featured {
			flex-direction: column;
			align-items: stretch;
			padding: var(--musify-spacing-large) var(--musify-spacing-medium);
		}
	}
</style>
