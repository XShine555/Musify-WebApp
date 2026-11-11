<script lang="ts">
	import LikeButton from '#lib/components/player/LikeButton.svelte';
	import queueMusicIcon from '@iconify-icons/material-symbols/queue-music';
	import desktopWindowsOutlineRoundedIcon from '@iconify-icons/material-symbols/desktop-windows-outline-rounded';
	import volumeOffRoundedIcon from '@iconify-icons/material-symbols/volume-off-rounded';
	import volumeDownRoundedIcon from '@iconify-icons/material-symbols/volume-down-rounded';
	import volumeUpIcon from '@iconify-icons/material-symbols/volume-up';
	import pauseRoundedIcon from '@iconify-icons/material-symbols/pause-rounded';
	import playArrowIcon from '@iconify-icons/material-symbols/play-arrow';
	import repeatRoundedIcon from '@iconify-icons/material-symbols/repeat-rounded';
	import shuffleRoundedIcon from '@iconify-icons/material-symbols/shuffle-rounded';
	import skipNextIcon from '@iconify-icons/material-symbols/skip-next-rounded';
	import skipPreviousIcon from '@iconify-icons/material-symbols/skip-previous-rounded';

	import IconButton from '#lib/components/ui/IconButton.svelte';
	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import RangeSlider from '#lib/components/ui/RangeSlider.svelte';
	import type { PlaybackTrack } from '#lib/types/music';

	type Actions = {
		onPlay: () => void;
		onPrevious: () => void;
		onNext: () => void;
		onShuffle: () => void;
		onRepeat: () => void;
		onLike: () => void;
		onDevice: () => void;
		onQueue: () => void;
		onSeek: (seconds: number) => void;
		onVolume: (volume: number) => void;
		onMute: () => void;
	};

	type Props = {
		track: PlaybackTrack | null;
		isAuthenticated: boolean;
		durationSeconds: number;
		positionSeconds?: number;
		volume?: number;
		isLiked: boolean;
		actions: Actions;
		isPlaying?: boolean;
		isMuted?: boolean;
		isRepeating?: boolean;
		isShuffling?: boolean;
		pendingActions?: boolean;
		likePending?: boolean;
		playbackUnavailable?: boolean;
		queueUnavailable?: boolean;
		nowPlayingHref?: string;
	};

	let {
		track,
		isAuthenticated,
		durationSeconds,
		positionSeconds = $bindable(0),
		volume = $bindable(1),
		isLiked,
		actions,
		isPlaying = false,
		isMuted = false,
		isRepeating = false,
		isShuffling = false,
		pendingActions = false,
		likePending = pendingActions,
		playbackUnavailable = false,
		queueUnavailable = false,
		nowPlayingHref = '/now-playing'
	}: Props = $props();

	const volumeIcon = $derived.by(() => {
		if (isMuted || volume <= 0) {
			return volumeOffRoundedIcon;
		}

		return volume <= 0.5 ? volumeDownRoundedIcon : volumeUpIcon;
	});

	function handleVolumeInput(event: Event & { currentTarget: HTMLInputElement }) {
		const nextVolume = event.currentTarget.valueAsNumber;
		actions.onVolume(nextVolume);

		if (isMuted && nextVolume > 0) {
			actions.onMute();
		}
	}

	function formatTime(seconds: number): string {
		const wholeSeconds = Math.max(0, Math.floor(seconds));
		const minutes = Math.floor(wholeSeconds / 60);
		const remainingSeconds = String(wholeSeconds % 60).padStart(2, '0');

		return `${minutes}:${remainingSeconds}`;
	}
</script>

<footer aria-label="Playback controls">
	<div class="current-track">
		{#if track}
			<a class="cover" href={nowPlayingHref} aria-label="Open now playing">
				<CoverImage src={track.coverSrc} loading="eager" />
			</a>
		{:else}
			<div class="cover"></div>
		{/if}
		<div class="details">
			<span class="title">{track?.title ?? ''}</span>
			<span class="artist">{track?.artist ?? ''}</span>
		</div>
		{#if isAuthenticated}
			<LikeButton
				trackId={track?.id}
				{isLiked}
				label={isLiked ? 'Unlike track' : 'Like track'}
				onLike={actions.onLike}
				disabled={likePending || !track}
			/>
		{/if}
	</div>

	<div class="playback">
		<div class="buttons">
			<IconButton
				label="Shuffle"
				class="shuffle-control"
				icon={shuffleRoundedIcon}
				aria-pressed={isShuffling}
				disabled={!track || queueUnavailable}
				onclick={actions.onShuffle}
			/>
			<IconButton
				label="Previous track"
				class="skip-control"
				icon={skipPreviousIcon}
				disabled={!track || queueUnavailable}
				onclick={actions.onPrevious}
			/>
			<IconButton
				label={isPlaying ? 'Pause' : 'Play'}
				class={isPlaying ? 'pause-control' : 'play-control'}
				icon={isPlaying ? pauseRoundedIcon : playArrowIcon}
				variant="play"
				aria-pressed={isPlaying}
				disabled={!track || playbackUnavailable}
				onclick={actions.onPlay}
			/>
			<IconButton
				label="Next track"
				class="skip-control"
				icon={skipNextIcon}
				disabled={!track || queueUnavailable}
				onclick={actions.onNext}
			/>
			<IconButton
				label="Repeat"
				class="repeat-control"
				icon={repeatRoundedIcon}
				aria-pressed={isRepeating}
				disabled={!track || queueUnavailable}
				onclick={actions.onRepeat}
			/>
		</div>
		<div
			class="progress"
			style:--time-width={`${Math.max(4, formatTime(durationSeconds).length)}ch`}
		>
			<span>{formatTime(positionSeconds)}</span>
			<div class="progress-range">
				<RangeSlider
					label="Playback position"
					max={durationSeconds}
					step={0.1}
					disabled={!track}
					bind:value={positionSeconds}
					oninput={(event) => actions.onSeek(event.currentTarget.valueAsNumber)}
				/>
			</div>
			<span>{formatTime(durationSeconds)}</span>
		</div>
	</div>

	<div class="device" class:unauthenticated={!isAuthenticated}>
		{#if isAuthenticated}
			<IconButton
				label="Play on this device"
				icon={desktopWindowsOutlineRoundedIcon}
				disabled={pendingActions || queueUnavailable}
				onclick={actions.onDevice}
			/>
		{/if}
		<IconButton
			label={isMuted ? 'Unmute' : 'Mute'}
			icon={volumeIcon}
			aria-pressed={isMuted}
			style="color: var(--musify-color-icon-secondary)"
			onclick={actions.onMute}
		/>
		<div class="volume-range">
			<RangeSlider
				label="Volume level"
				variant="volume"
				max={1}
				step={0.01}
				value={isMuted ? 0 : volume}
				oninput={handleVolumeInput}
			/>
		</div>
		{#if isAuthenticated}
			<IconButton
				label="Open queue"
				icon={queueMusicIcon}
				disabled={!track || queueUnavailable}
				onclick={actions.onQueue}
			/>
		{/if}
	</div>
</footer>

<style>
	footer {
		box-sizing: border-box;
		display: flex;
		flex-shrink: 0;
		align-items: center;
		justify-content: space-between;
		gap: var(--musify-spacing-large);
		width: 100%;
		height: 100%;
		min-height: 100%;
		padding: var(--musify-spacing-large) var(--musify-spacing-triple-extra-large)
			var(--musify-spacing-large) var(--musify-spacing-large);
		overflow: hidden;
		border-radius: var(--musify-radius-large);
		background: var(--musify-color-bg-surface);
		box-shadow: var(--musify-elevation-floating);
		font-optical-sizing: none;
		font-variation-settings: 'opsz' 14;
		letter-spacing: var(--musify-letter-spacing-normal);
	}

	footer :global(button:not(:disabled)) {
		cursor: pointer;
	}

	.current-track,
	.buttons,
	.progress,
	.device {
		display: flex;
		align-items: center;
	}

	.current-track {
		flex: 0 1 17.1875rem;
		gap: var(--musify-spacing-small);
		min-width: 0;
	}

	.cover {
		display: block;
		flex: 0 0 56px;
		width: 56px;
		height: 56px;
		overflow: hidden;
		border-radius: var(--musify-spacing-compact);
		background: var(--musify-color-bg-image-placeholder);
	}

	.cover[href] {
		color: inherit;
		cursor: pointer;
	}
	.cover[href]:focus-visible {
		outline: 2px solid var(--musify-color-accent-primary);
		outline-offset: 3px;
	}

	.details {
		display: flex;
		flex-direction: column;
		flex: 0 1 auto;
		gap: var(--musify-spacing-minimal);
		max-width: 100%;
		/* Keep the Figma text width as a minimum while longer titles can grow. */
		min-width: 98px;
		overflow: hidden;
		white-space: nowrap;
	}

	.title {
		overflow: hidden;
		font-size: var(--musify-font-size-small);
		font-weight: 500;
		line-height: var(--musify-line-height-large);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.artist {
		overflow: hidden;
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-caption);
		line-height: normal;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.playback {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--musify-spacing-extra-small);
		flex: 0 1 24.75rem;
		min-width: 216px;
	}

	.buttons {
		gap: var(--musify-spacing-large);
	}

	.buttons :global(button:not([data-variant='play'])) {
		width: 20px;
		height: 20px;
	}

	.buttons :global(button:not([data-variant='play']) svg) {
		width: 16px;
		height: 16px;
	}

	.buttons :global(button[data-variant='play']) {
		width: 40px;
		height: 40px;
		color: var(--musify-color-text-on-accent);
	}

	.buttons :global(button[data-variant='play'] svg) {
		width: 20px;
		height: 20px;
		transform: none;
	}

	/* Match the visible Figma vectors, independently of Iconify's internal padding. */
	.buttons :global(svg path),
	.current-track :global(button.like-button svg path) {
		transform-box: fill-box;
		transform-origin: center;
	}
	.current-track :global(button.like-button svg path) {
		transform: scale(1.1);
	}
	.buttons :global(.shuffle-control svg path) {
		transform: scale(1.25);
	}
	.buttons :global(.skip-control svg path) {
		/* 15.333 x 14.2px artwork within the 16px SVG. */
		transform: scale(calc(23 / 13), 1.775);
	}
	.buttons :global(.play-control svg path) {
		/* 13.333 x 16.667px artwork within the 20px SVG. */
		transform: scale(calc(16 / 11), calc(10 / 7));
	}
	.buttons :global(.repeat-control svg path) {
		/* 14 x 14.667px artwork within the 16px SVG. */
		transform: scale(1.224553, 1.150266);
	}

	.progress {
		gap: var(--musify-spacing-medium);
		width: 100%;
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-caption);
		font-weight: 500;
		line-height: 14px;
		font-variant-numeric: tabular-nums;
	}
	.progress > span {
		/* Reserve time columns for the track duration, not the changing elapsed value. */
		flex: 0 0 var(--time-width);
	}
	.progress > span:last-child {
		text-align: right;
	}

	.progress-range {
		flex: 1;
		min-width: 0;
	}

	.device {
		flex: 0 1 235px;
		min-width: 124px;
		gap: var(--musify-spacing-medium);
		padding-right: 4px;
	}

	.volume-range {
		flex: 1;
		min-width: 0;
	}

	.device.unauthenticated {
		flex-basis: 152px;
	}

	.device.unauthenticated .volume-range {
		flex: 0 1 112px;
		max-width: 112px;
	}

	@container application (max-width: 1024px) {
		footer {
			padding: var(--musify-spacing-large) 20px var(--musify-spacing-large)
				var(--musify-spacing-large);
		}
	}

	@container application (max-width: 600px) {
		footer {
			justify-content: space-between;
			gap: var(--musify-spacing-extra-small);
			padding: var(--musify-spacing-small);
		}

		.current-track {
			flex: 1;
			gap: var(--musify-spacing-extra-small);
			min-width: 0;
		}

		.cover {
			flex: 0 0 48px;
			height: 48px;
		}

		.details {
			max-width: none;
			min-width: 0;
		}
		.title {
			font-size: var(--musify-font-size-small);
			line-height: var(--musify-line-height-large);
		}
		.artist {
			font-size: var(--musify-font-size-caption);
			line-height: var(--musify-line-height-medium);
		}

		.current-track :global(button) {
			width: 48px;
			height: 48px;
		}

		.playback {
			flex: 0 0 auto;
			align-items: center;
			min-width: 0;
		}

		.buttons {
			justify-content: space-between;
			gap: var(--musify-spacing-extra-small);
		}

		.buttons :global(button[data-variant='play']) {
			position: relative;
			width: 48px;
			height: 48px;
			background: transparent;
		}
		.buttons :global(button[data-variant='play']::before) {
			content: '';
			position: absolute;
			inset: 4px;
			border-radius: 50%;
			background: var(--musify-color-accent-primary);
		}
		.buttons :global(button[data-variant='play'] svg) {
			width: 20px;
			height: 20px;
			position: relative;
		}

		.buttons :global(button:not([data-variant='play']) svg) {
			width: 16px;
			height: 16px;
		}

		.buttons :global(button:nth-child(1)),
		.buttons :global(button:nth-child(5)),
		.progress,
		.device {
			display: none;
		}

		.buttons :global(button:nth-child(2)),
		.buttons :global(button:nth-child(4)) {
			width: 48px;
			height: 48px;
		}
	}
</style>
