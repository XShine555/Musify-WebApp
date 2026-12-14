<script lang="ts">
	import Icon from '@iconify/svelte';
	import { getContext } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import chevronRightRoundedIcon from '@iconify-icons/material-symbols/chevron-right-rounded';
	import pauseRoundedIcon from '@iconify-icons/material-symbols/pause-rounded';
	import playArrowIcon from '@iconify-icons/material-symbols/play-arrow';
	import repeatRoundedIcon from '@iconify-icons/material-symbols/repeat-rounded';
	import shuffleRoundedIcon from '@iconify-icons/material-symbols/shuffle-rounded';
	import skipNextIcon from '@iconify-icons/material-symbols/skip-next-rounded';
	import skipPreviousIcon from '@iconify-icons/material-symbols/skip-previous-rounded';

	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import { coverSrcAtSize } from '#lib/data/artwork';
	import IconButton from '#lib/components/ui/IconButton.svelte';
	import InfiniteScrollTrigger from '#lib/components/ui/InfiniteScrollTrigger.svelte';
	import RangeSlider from '#lib/components/ui/RangeSlider.svelte';
	import { PLAYBACK_CONTEXT, type PlaybackSession } from '#lib/player/session.svelte.ts';
	import type { PageProps } from '#route-types/(app)/now-playing';
	import { resolveHref } from '#lib/utils/resolve-href.ts';

	// Playing a long playlist queues every song: rows are drawn in batches as the page scrolls.
	const VISIBLE_QUEUE_BATCH_SIZE = 30;

	let { data }: PageProps = $props();
	let visibleQueueCount = $state(VISIBLE_QUEUE_BATCH_SIZE);

	const playback = getContext<PlaybackSession>(PLAYBACK_CONTEXT);
	const snapshot = $derived(playback.snapshot);
	const initialPlayback = $derived(data.illustrativePlayback);
	const currentTrack = $derived(snapshot?.currentTrack ?? initialPlayback?.tracks[0] ?? null);
	// Illustrative tracks have no API id, so they keep their own artwork (or the placeholder).
	const currentTrackCoverSrc = $derived.by(() => {
		if (!currentTrack) {
			return undefined;
		}

		if (data.isIllustrative) {
			return coverSrcAtSize(currentTrack.coverSrc, 'large');
		}

		return `/api/tracks/${encodeURIComponent(currentTrack.id)}/cover?size=large`;
	});
	const upcomingTracks = $derived(
		snapshot?.queue.slice(snapshot.currentIndex + 1) ?? initialPlayback?.tracks.slice(1) ?? []
	);
	const visibleUpcomingTracks = $derived(upcomingTracks.slice(0, visibleQueueCount));
	const durationSeconds = $derived(snapshot?.durationSeconds ?? currentTrack?.durationSeconds ?? 0);
	const isLiked = $derived(
		Boolean(currentTrack && playback.librarySnapshot?.likedTrackIds?.includes(currentTrack.id))
	);
	let positionSeconds = $derived(
		snapshot ? playback.positionSeconds : (initialPlayback?.positionSeconds ?? 0)
	);

	function formatTime(seconds: number): string {
		const wholeSeconds = Math.max(0, Math.floor(seconds));

		return `${Math.floor(wholeSeconds / 60)}:${String(wholeSeconds % 60).padStart(2, '0')}`;
	}

	function goBack() {
		if (typeof window !== 'undefined' && window.history.length > 1) {
			window.history.back();
		} else {
			void goto(resolveHref('/'));
		}
	}

	function togglePlayback() {
		if (snapshot?.isPlaying) {
			playback.controller?.pause();
		} else {
			void playback.controller?.resume();
		}
	}

	function moveTrack(offset: number) {
		playback.library?.cancelPlaylist();
		if (data.isIllustrative && snapshot?.queue.length) {
			const index =
				(snapshot.currentIndex + offset + snapshot.queue.length) % snapshot.queue.length;
			playback.controller?.prepareQueue(snapshot.queue, index);

			return;
		}

		if (offset > 0) {
			void playback.controller?.next();
		} else {
			void playback.controller?.previous();
		}
	}

	function seek(seconds: number) {
		if (data.isIllustrative && snapshot) {
			playback.controller?.prepareQueue(snapshot.queue, snapshot.currentIndex, seconds);
		} else {
			playback.controller?.seek(seconds);
		}
	}

	function toggleLike() {
		if (currentTrack && !data.isIllustrative) {
			void playback.library?.toggleLike(currentTrack.id);
		}
	}
</script>

<svelte:head>
	<title
		>{currentTrack ? `${currentTrack.title} · ${currentTrack.artist}` : 'Now playing'} - Musify</title
	>
</svelte:head>

<section class="now-playing-screen" aria-label="Now playing">
	<header class="back-navigation">
		<button type="button" aria-label="Go back" onclick={goBack}>
			<Icon icon={chevronRightRoundedIcon} aria-hidden="true" />
		</button>
	</header>

	<div class="track-stage">
		<div class="artwork">
			<CoverImage src={currentTrackCoverSrc} loading="eager" type="song" />
		</div>
		{#if currentTrack}
			<div class="track-metadata">
				<h1>{currentTrack.title}</h1>
				<p>{currentTrack.artist}</p>
			</div>
		{/if}
	</div>

	{#if currentTrack}
		<section class="mobile-controls" aria-label="Playback controls">
			<div class="song-progress">
				<span>{formatTime(positionSeconds)}</span>
				<div class="progress-range">
					<RangeSlider
						label="Playback position"
						max={Math.max(1, durationSeconds)}
						step={0.1}
						disabled={!currentTrack}
						bind:value={positionSeconds}
						oninput={(event) => seek(event.currentTarget.valueAsNumber)}
					/>
				</div>
				<span>{formatTime(durationSeconds)}</span>
			</div>
			<div class="mobile-buttons">
				<IconButton
					label="Shuffle"
					icon={shuffleRoundedIcon}
					aria-pressed={snapshot?.isShuffling ?? false}
					disabled={!currentTrack || !data.user}
					onclick={() => playback.controller?.setShuffle(!snapshot?.isShuffling)}
				/>
				<IconButton
					label="Previous track"
					icon={skipPreviousIcon}
					disabled={!currentTrack || !data.user}
					onclick={() => moveTrack(-1)}
				/>
				<IconButton
					label={snapshot?.isPlaying ? 'Pause' : 'Play'}
					icon={snapshot?.isPlaying ? pauseRoundedIcon : playArrowIcon}
					variant="play"
					aria-pressed={snapshot?.isPlaying ?? false}
					disabled={!currentTrack || data.isIllustrative}
					onclick={togglePlayback}
				/>
				<IconButton
					label="Next track"
					icon={skipNextIcon}
					disabled={!currentTrack || !data.user}
					onclick={() => moveTrack(1)}
				/>
				<IconButton
					label="Repeat"
					icon={repeatRoundedIcon}
					aria-pressed={snapshot?.isRepeating ?? false}
					disabled={!currentTrack || !data.user}
					onclick={() => playback.controller?.setRepeat(!snapshot?.isRepeating)}
				/>
			</div>
		</section>

		<section class="mobile-queue" aria-label="Up next">
			<h2>Up next</h2>
			{#if upcomingTracks.length === 0}
				<p class="queue-empty">Your queue is empty</p>
			{:else}
				<div class="queue-list">
					{#each visibleUpcomingTracks as track, index (snapshot?.entryIds[snapshot.currentIndex + 1 + index] ?? index)}
						<div
							class="queue-item"
							data-context-menu-kind="track"
							data-queue-entry-id={snapshot?.entryIds[snapshot.currentIndex + 1 + index]}
							data-track-id={track.id}
							data-track-title={track.title}
							data-track-artist={track.artist}
							data-track-duration="0"
							data-track-cover={track.coverSrc ?? ''}
						>
							<div class="queue-cover"><CoverImage src={track.coverSrc} /></div>
							<div class="queue-details">
								<span class="queue-title">{track.title}</span>
								<span class="queue-artist">{track.artist}</span>
							</div>
						</div>
					{/each}
				</div>
				<InfiniteScrollTrigger
					hasMore={visibleQueueCount < upcomingTracks.length}
					isLoading={false}
					hasError={false}
					onLoadMore={() => (visibleQueueCount += VISIBLE_QUEUE_BATCH_SIZE)}
					onRetry={() => (visibleQueueCount += VISIBLE_QUEUE_BATCH_SIZE)}
				/>
			{/if}
		</section>
	{/if}
</section>

<style>
	.now-playing-screen {
		--musify-now-playing-back-navigation-basis: 64px;
		--musify-now-playing-back-navigation-padding-inline-desktop: var(--musify-spacing-compact);
		--musify-now-playing-back-navigation-padding-block-start-desktop: 24px;
		--musify-now-playing-back-button-size-desktop: 40px;
		--musify-now-playing-stage-gap-desktop: 20px;
		--musify-now-playing-stage-padding-inline-desktop: var(--musify-spacing-compact);
		--musify-now-playing-stage-padding-block-end-desktop: 24px;
		--musify-now-playing-artwork-max-size-desktop: 480px;
		--musify-now-playing-artwork-viewport-inset-desktop: 64px;
		--musify-now-playing-artwork-height-offset-desktop: 360px;
		--musify-now-playing-artwork-min-size-desktop: 240px;
		--musify-now-playing-artwork-radius: 13px;
		--musify-now-playing-metadata-gap: 4px;
		--musify-now-playing-metadata-max-width: 600px;
		--musify-now-playing-screen-padding-block-compact: 24px;
		--musify-now-playing-screen-padding-inline-compact: var(--musify-spacing-compact);
		--musify-now-playing-back-navigation-size-compact: 48px;
		--musify-now-playing-stage-size-compact: 410px;
		--musify-now-playing-stage-height-offset-compact: 180px;
		--musify-now-playing-stage-gap-compact: 16px;
		--musify-now-playing-artwork-max-size-compact: 300px;
		--musify-now-playing-artwork-height-offset-compact: 500px;
		--musify-now-playing-artwork-min-size-compact: 180px;
		--musify-now-playing-content-inset-compact: calc(
			2 * var(--musify-now-playing-screen-padding-inline-compact)
		);
		--musify-now-playing-controls-gap: 20px;
		--musify-now-playing-progress-gap: 12px;
		--musify-now-playing-transport-gap: clamp(16px, 7vw, 28px);
		--musify-now-playing-transport-target-size: 48px;
		--musify-now-playing-queue-margin-block-start: 32px;
		--musify-now-playing-queue-padding-block-end: 12px;
		--musify-now-playing-queue-heading-margin-block-end: 10px;
		--musify-now-playing-queue-item-height: 72px;
		--musify-now-playing-queue-cover-size: 48px;
		--musify-now-playing-queue-artist-line-height: 17px;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		width: 100%;
		min-height: 100%;
		background: var(--musify-color-bg-base);
	}

	.back-navigation {
		box-sizing: border-box;
		display: flex;
		flex: 0 0 var(--musify-now-playing-back-navigation-basis);
		align-items: center;
		padding: var(--musify-now-playing-back-navigation-padding-block-start-desktop)
			var(--musify-now-playing-back-navigation-padding-inline-desktop) 0;
	}

	.back-navigation button {
		box-sizing: border-box;
		display: grid;
		place-items: center;
		width: var(--musify-now-playing-back-button-size-desktop);
		height: var(--musify-now-playing-back-button-size-desktop);
		padding: 0;
		border: 0;
		border-radius: var(--musify-radius-fully-rounded);
		background: transparent;
		color: var(--musify-color-icon-secondary);
		cursor: pointer;
	}

	.back-navigation button:hover {
		background: var(--musify-color-bg-surface);
	}

	.back-navigation button:focus-visible {
		outline: var(--musify-focus-ring-width) solid var(--musify-color-accent-primary);
		outline-offset: var(--musify-focus-ring-offset);
	}

	.back-navigation :global(svg) {
		width: var(--musify-icon-size-navigation);
		height: var(--musify-icon-size-navigation);
		transform: rotate(180deg);
	}

	.track-stage {
		box-sizing: border-box;
		display: flex;
		flex: 1 1 auto;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: var(--musify-now-playing-stage-gap-desktop);
		min-height: 0;
		padding: 0 var(--musify-now-playing-stage-padding-inline-desktop)
			var(--musify-now-playing-stage-padding-block-end-desktop);
	}

	.artwork {
		flex: 0 1 auto;
		width: min(
			var(--musify-now-playing-artwork-max-size-desktop),
			calc(100vw - var(--musify-now-playing-artwork-viewport-inset-desktop)),
			calc(100dvh - var(--musify-now-playing-artwork-height-offset-desktop))
		);
		min-width: var(--musify-now-playing-artwork-min-size-desktop);
		max-width: 100%;
		aspect-ratio: 1;
		overflow: hidden;
		border-radius: var(--musify-now-playing-artwork-radius);
		background: var(--musify-color-bg-image-placeholder);
	}

	.track-metadata {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--musify-now-playing-metadata-gap);
		max-width: 100%;
		text-align: center;
	}

	h1,
	p {
		margin: 0;
	}

	.track-metadata h1 {
		max-width: min(70vw, var(--musify-now-playing-metadata-max-width));
		overflow: hidden;
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-hero);
		font-weight: var(--musify-font-weight-semi-bold);
		line-height: var(--musify-line-height-size44);
		letter-spacing: var(--musify-letter-spacing-tight08);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.track-metadata p {
		max-width: min(70vw, var(--musify-now-playing-metadata-max-width));
		overflow: hidden;
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-medium);
		line-height: var(--musify-line-height-metric);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.mobile-controls,
	.mobile-queue {
		display: none;
	}

	@container application (max-width: 1024px) {
		.now-playing-screen {
			--musify-now-playing-back-navigation-basis: var(
				--musify-now-playing-back-navigation-size-compact
			);
			min-height: 100%;
			padding: var(--musify-now-playing-screen-padding-block-compact)
				var(--musify-now-playing-screen-padding-inline-compact);
		}

		.back-navigation {
			flex: 0 0 var(--musify-now-playing-back-navigation-size-compact);
			min-height: var(--musify-now-playing-back-navigation-size-compact);
			padding: 0;
		}

		.back-navigation button {
			width: var(--musify-now-playing-back-navigation-size-compact);
			height: var(--musify-now-playing-back-navigation-size-compact);
			flex: 0 0 var(--musify-now-playing-back-navigation-size-compact);
		}

		.track-stage {
			flex: 0 0
				max(
					var(--musify-now-playing-stage-size-compact),
					calc(100dvh - var(--musify-now-playing-stage-height-offset-compact))
				);
			gap: var(--musify-now-playing-stage-gap-compact);
			min-height: var(--musify-now-playing-stage-size-compact);
			padding: 0;
		}

		.artwork {
			flex: 0 0 auto;
			width: min(
				var(--musify-now-playing-artwork-max-size-compact),
				100%,
				calc(100dvh - var(--musify-now-playing-artwork-height-offset-compact))
			);
			min-width: var(--musify-now-playing-artwork-min-size-compact);
		}

		.track-metadata h1 {
			max-width: calc(100vw - var(--musify-now-playing-content-inset-compact));
			font-size: var(--musify-font-size-heading-medium);
			line-height: var(--musify-line-height-size28);
			letter-spacing: var(--musify-letter-spacing-tight02);
		}

		.track-metadata p {
			max-width: calc(100vw - var(--musify-now-playing-content-inset-compact));
			font-size: var(--musify-font-size-small);
			line-height: var(--musify-line-height-large);
		}

		.mobile-controls {
			display: flex;
			flex-direction: column;
			gap: var(--musify-now-playing-controls-gap);
		}

		.song-progress {
			display: flex;
			align-items: center;
			gap: var(--musify-now-playing-progress-gap);
			color: var(--musify-color-text-secondary);
			font-size: var(--musify-font-size-caption);
			font-weight: var(--musify-font-weight-medium);
			line-height: var(--musify-line-height-medium);
			font-variant-numeric: tabular-nums;
		}

		.progress-range {
			flex: 1 1 auto;
			min-width: 0;
		}

		.mobile-buttons {
			display: flex;
			align-items: center;
			justify-content: center;
			gap: var(--musify-now-playing-transport-gap);
			min-height: var(--musify-now-playing-transport-target-size);
		}

		.mobile-queue {
			display: block;
			flex: 0 0 auto;
			margin-top: var(--musify-now-playing-queue-margin-block-start);
			padding-bottom: var(--musify-now-playing-queue-padding-block-end);
		}

		.mobile-queue h2 {
			margin: 0 0 var(--musify-now-playing-queue-heading-margin-block-end);
			color: var(--musify-color-text-primary);
			font-size: var(--musify-font-size-heading-small);
			font-weight: var(--musify-font-weight-regular);
			line-height: var(--musify-line-height-heading-medium);
		}

		.queue-list {
			display: flex;
			flex-direction: column;
		}

		/* Off-screen rows skip layout and paint; the size keeps the scroll length stable. */
		.queue-item {
			box-sizing: border-box;
			display: flex;
			flex: 0 0 var(--musify-now-playing-queue-item-height);
			content-visibility: auto;
			contain-intrinsic-size: auto var(--musify-now-playing-queue-item-height);
			align-items: center;
			gap: var(--musify-spacing-small);
			min-width: 0;
			height: var(--musify-now-playing-queue-item-height);
			padding: var(--musify-spacing-small);
			border-radius: var(--musify-radius-medium);
		}

		.queue-cover {
			flex: 0 0 var(--musify-now-playing-queue-cover-size);
			width: var(--musify-now-playing-queue-cover-size);
			height: var(--musify-now-playing-queue-cover-size);
			overflow: hidden;
			border-radius: var(--musify-radius-small);
			background: var(--musify-color-bg-image-placeholder);
		}

		.queue-details {
			display: flex;
			flex-direction: column;
			gap: var(--musify-spacing-extra-extra-small);
			min-width: 0;
		}

		.queue-title,
		.queue-artist {
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}

		.queue-title {
			color: var(--musify-color-text-primary);
			font-size: var(--musify-font-size-medium);
			font-weight: var(--musify-font-weight-medium);
			line-height: var(--musify-line-height-size21);
		}

		.queue-artist {
			color: var(--musify-color-text-secondary);
			font-size: var(--musify-font-size-label);
			line-height: var(--musify-now-playing-queue-artist-line-height);
		}

		.queue-empty {
			margin: var(--musify-spacing-extra-small) 0 0;
			color: var(--musify-color-text-secondary);
			font-size: var(--musify-font-size-small);
		}
	}

	@container application (max-width: 600px) {
		.now-playing-screen {
			--musify-now-playing-screen-padding-inline-compact: var(--musify-spacing-extra-small);
		}
	}
</style>
