<script lang="ts">
	import playIcon from '@iconify-icons/ant-design/caret-right-outlined';
	import shuffleIcon from '@iconify-icons/ant-design/retweet-outlined';

	import IconButton from '#lib/components/ui/IconButton.svelte';
	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import { formatTrackDuration } from '#lib/data/tracks';
	import type { CatalogTrack, MusicCollection } from '#lib/types/music';

	type Props = {
		playlist: MusicCollection;
		metadata: string;
		mostPlayedTracks: readonly CatalogTrack[];
		onPlay: () => void;
		onShuffle: () => void;
		onSelectTrack: (trackId: string) => void;
		playbackUnavailable?: boolean;
	};

	let {
		playlist,
		metadata,
		mostPlayedTracks,
		onPlay,
		onShuffle,
		onSelectTrack,
		playbackUnavailable = false
	}: Props = $props();
</script>

<section class="featured" aria-label="Featured playlist">
	<div class="overview">
		<div class="information">
			<div class="cover" aria-hidden="true">
				<CoverImage src={playlist.coverSrc} type="playlist" />
			</div>

			<div class="description">
				<p class="label">FEATURED PLAYLIST</p>
				<h2>{playlist.title}</h2>
				<p class="metadata">{metadata}</p>
				<p class="summary">{playlist.subtitle ?? ''}</p>
			</div>
		</div>

		<div class="actions">
			<IconButton
				label={`Play ${playlist.title}`}
				icon={playIcon}
				variant="playlist-play"
				onclick={onPlay}
				disabled={playbackUnavailable}
			/>
			<IconButton
				label={`Shuffle ${playlist.title}`}
				icon={shuffleIcon}
				variant="playlist-shuffle"
				onclick={onShuffle}
				disabled={playbackUnavailable}
			/>
		</div>
	</div>

	<div class="most-played">
		<h3>Most played in this playlist</h3>
		<ol>
			{#each mostPlayedTracks as track (track.id)}
				<li>
					<button
						type="button"
						data-context-menu-kind="track"
						data-track-id={track.id}
						data-track-title={track.title}
						data-track-artist={track.artist}
						data-track-duration={track.durationSeconds}
						data-track-cover={track.coverSrc ?? ''}
						data-playback-available={track.playbackAvailable !== false && !playbackUnavailable}
						onclick={() => onSelectTrack(track.id)}
						aria-label={`Play ${track.title} by ${track.artist}`}
						disabled={playbackUnavailable}
					>
						<span class="track-cover" aria-hidden="true">
							<CoverImage src={track.coverSrc} />
						</span>
						<span class="track-details">
							<span class="track-title">{track.title}</span>
							<span class="artist">{track.artist}</span>
						</span>
						<span class="duration">{formatTrackDuration(track.durationSeconds)}</span>
					</button>
				</li>
			{/each}
		</ol>
	</div>
</section>

<style>
	.featured {
		--musify-featured-playlist-cover-size: 220px;
		--musify-featured-playlist-cover-size-compact: 185px;
		--musify-featured-playlist-cover-radius: 13px;
		--musify-featured-playlist-summary-width: 280px;
		--musify-featured-playlist-actions-width: 220px;
		--musify-featured-playlist-track-row-height: 66px;
		--musify-featured-playlist-track-cover-size: 42px;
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

	.actions {
		display: flex;
		justify-content: center;
		gap: var(--musify-spacing-small);
		width: var(--musify-featured-playlist-actions-width);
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

	button {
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
	}

	.track-cover {
		flex: 0 0 var(--musify-featured-playlist-track-cover-size);
		height: var(--musify-featured-playlist-track-cover-size);
		border-radius: var(--musify-radius-small);
		overflow: hidden;
		background: var(--musify-color-bg-image-placeholder);
	}

	.track-details {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: var(--musify-spacing-minimal);
		min-width: 0;
	}

	.track-title {
		font-size: var(--musify-font-size-navigation);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-size21);
	}

	.artist {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-extra-small);
		font-weight: var(--musify-font-weight-regular);
		line-height: var(--musify-line-height-heading-small);
	}

	.track-title,
	.artist {
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}

	.duration {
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
</style>
