<script lang="ts">
	import queueMusicIcon from '@iconify-icons/material-symbols/queue-music';
	import volumeOffRoundedIcon from '@iconify-icons/material-symbols/volume-off-rounded';
	import volumeDownRoundedIcon from '@iconify-icons/material-symbols/volume-down-rounded';
	import volumeUpIcon from '@iconify-icons/material-symbols/volume-up';
	import pauseRoundedIcon from '@iconify-icons/material-symbols/pause-rounded';
	import playArrowIcon from '@iconify-icons/material-symbols/play-arrow';
	import repeatRoundedIcon from '@iconify-icons/material-symbols/repeat-rounded';
	import shuffleRoundedIcon from '@iconify-icons/material-symbols/shuffle-rounded';
	import skipNextIcon from '@iconify-icons/material-symbols/skip-next-rounded';
	import skipPreviousIcon from '@iconify-icons/material-symbols/skip-previous-rounded';

	import DevicePicker from '#lib/components/player/DevicePicker.svelte';
	import LikeButton from '#lib/components/player/LikeButton.svelte';
	import IconButton from '#lib/components/ui/IconButton.svelte';
	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import RangeSlider from '#lib/components/ui/RangeSlider.svelte';
	import { formatTrackDuration } from '#lib/data/tracks';
	import { SEEK_KEYBOARD_STEP_SECONDS } from '#lib/player/controller';
	import type { PlaybackDevice, PlaybackTrack } from '#lib/types/music';
	import { resolveHref } from '#lib/utils/resolve-href';

	type Actions = {
		onPlay: () => void;
		onPrevious: () => void;
		onNext: () => void;
		onShuffle: () => void;
		onRepeat: () => void;
		onLike: () => void;
		onTransfer: (deviceId: string) => void;
		onQueue: () => void;
		onSeek: (seconds: number) => Promise<void>;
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
		likePending?: boolean;
		playbackUnavailable?: boolean;
		queueUnavailable?: boolean;
		isQueueOpen?: boolean;
		devices?: readonly PlaybackDevice[];
		activeDeviceId?: string | null;
		thisDeviceId?: string | null;
		nowPlayingHref?: string;
	};

	let {
		track,
		isAuthenticated,
		durationSeconds,
		positionSeconds = 0,
		volume = $bindable(1),
		isLiked,
		actions,
		isPlaying = false,
		isMuted = false,
		isRepeating = false,
		isShuffling = false,
		likePending = false,
		playbackUnavailable = false,
		queueUnavailable = false,
		isQueueOpen = false,
		devices = [],
		activeDeviceId = null,
		thisDeviceId = null,
		nowPlayingHref = '/now-playing'
	}: Props = $props();

	let seekDraftSeconds = $state<number | null>(null);

	const volumeIcon = $derived.by(() => {
		if (isMuted || volume <= 0) {
			return volumeOffRoundedIcon;
		}

		return volume <= 0.5 ? volumeDownRoundedIcon : volumeUpIcon;
	});

	const remoteDeviceName = $derived(
		activeDeviceId !== null && activeDeviceId !== thisDeviceId
			? (devices.find((device) => device.id === activeDeviceId)?.name ?? null)
			: null
	);

	function handleVolumeInput(event: Event & { currentTarget: HTMLInputElement }) {
		const nextVolume = event.currentTarget.valueAsNumber;
		actions.onVolume(nextVolume);

		if (isMuted && nextVolume > 0) {
			actions.onMute();
		}
	}
</script>

<footer aria-label="Playback controls">
	<div class="current-track">
		{#if track}
			<a class="cover" href={resolveHref(nowPlayingHref)} aria-label="Open now playing">
				<CoverImage src={track.coverSrc} loading="eager" />
			</a>
		{:else}
			<div class="cover"></div>
		{/if}
		{#if track}
			<a class="details" href={resolveHref(nowPlayingHref)} aria-label="Open now playing">
				<span class="title">{track.title}</span>
				<span class="artist">{track.artist}</span>
			</a>
		{:else}
			<div class="details"></div>
		{/if}
		{#if isAuthenticated}
			<LikeButton
				trackId={track?.id}
				{isLiked}
				label={isLiked ? 'Unlike track' : 'Like track'}
				onLike={actions.onLike}
				presentation="player-target"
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
				presentation="player-transport"
				hideAtCompact
				aria-pressed={isShuffling}
				disabled={!track || queueUnavailable}
				onclick={actions.onShuffle}
			/>
			<IconButton
				label="Previous track"
				class="skip-control"
				icon={skipPreviousIcon}
				presentation="player-transport"
				disabled={!track || queueUnavailable}
				onclick={actions.onPrevious}
			/>
			<IconButton
				label={isPlaying ? 'Pause' : 'Play'}
				class={isPlaying ? 'pause-control' : 'play-control'}
				icon={isPlaying ? pauseRoundedIcon : playArrowIcon}
				variant="play"
				presentation="player-transport"
				aria-pressed={isPlaying}
				disabled={!track || playbackUnavailable}
				onclick={actions.onPlay}
			/>
			<IconButton
				label="Next track"
				class="skip-control"
				icon={skipNextIcon}
				presentation="player-transport"
				disabled={!track || queueUnavailable}
				onclick={actions.onNext}
			/>
			<IconButton
				label="Repeat"
				class="repeat-control"
				icon={repeatRoundedIcon}
				presentation="player-transport"
				hideAtCompact
				aria-pressed={isRepeating}
				disabled={!track || queueUnavailable}
				onclick={actions.onRepeat}
			/>
		</div>
		<div
			class="progress"
			style:--time-width={`${Math.max(4, formatTrackDuration(durationSeconds).length)}ch`}
		>
			<span>{formatTrackDuration(seekDraftSeconds ?? positionSeconds)}</span>
			<div class="progress-range">
				<RangeSlider
					label="Playback position"
					max={durationSeconds}
					step={0.1}
					keyboardStep={SEEK_KEYBOARD_STEP_SECONDS}
					disabled={!track}
					value={positionSeconds}
					bind:draftValue={seekDraftSeconds}
					onCommit={actions.onSeek}
				/>
			</div>
			<span>{formatTrackDuration(durationSeconds)}</span>
		</div>
	</div>

	<div class="device-area" class:unauthenticated={!isAuthenticated}>
		<div class="device">
			{#if isAuthenticated}
				<DevicePicker
					{devices}
					{activeDeviceId}
					{thisDeviceId}
					disabled={queueUnavailable}
					onTransfer={actions.onTransfer}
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
					aria-pressed={isQueueOpen}
					disabled={!track || queueUnavailable}
					onclick={actions.onQueue}
				/>
			{/if}
		</div>
		{#if remoteDeviceName}
			<span class="remote-device" title={`Playing on ${remoteDeviceName}`}>
				Playing on {remoteDeviceName}
			</span>
		{/if}
	</div>
</footer>

<style>
	footer {
		--musify-player-cover-size: 56px;
		--musify-player-compact-cover-size: 48px;
		--musify-player-details-min-width: 98px;
		--musify-player-track-preferred-basis: 17.1875rem;
		--musify-player-playback-preferred-basis: 24.75rem;
		--musify-player-playback-max-width: 34rem;
		--musify-player-playback-min-width: 216px;
		--musify-player-device-preferred-width: 235px;
		--musify-player-device-min-width: 124px;
		--musify-player-device-unauthenticated-width: 152px;
		--musify-player-volume-unauthenticated-width: 112px;
		--musify-player-progress-line-height: var(--musify-line-height-heading-small);
		box-sizing: border-box;
		display: flex;
		flex-shrink: 0;
		align-items: center;
		justify-content: space-between;
		gap: var(--musify-spacing-large);
		width: 100%;
		height: 100%;
		min-height: 100%;
		padding: var(--musify-spacing-large);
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
		flex: 0 1 var(--musify-player-track-preferred-basis);
		gap: var(--musify-spacing-small);
		min-width: 0;
	}

	.cover {
		display: block;
		flex: 0 0 var(--musify-player-cover-size);
		width: var(--musify-player-cover-size);
		height: var(--musify-player-cover-size);
		overflow: hidden;
		border-radius: var(--musify-spacing-compact);
		background: var(--musify-color-bg-image-placeholder);
	}

	.cover[href] {
		color: inherit;
		cursor: pointer;
	}
	.cover[href]:focus-visible {
		outline: var(--musify-focus-ring-width) solid var(--musify-color-accent-primary);
		outline-offset: var(--musify-focus-ring-offset-artwork);
	}

	a.details {
		color: inherit;
		cursor: pointer;
		text-decoration: none;
	}
	a.details:focus-visible {
		outline: var(--musify-focus-ring-width) solid var(--musify-color-accent-primary);
		outline-offset: var(--musify-focus-ring-offset-artwork);
	}

	.details {
		display: flex;
		flex-direction: column;
		flex: 0 1 auto;
		gap: var(--musify-spacing-minimal);
		max-width: 100%;
		/* Keep the Figma text width as a minimum while longer titles can grow. */
		min-width: var(--musify-player-details-min-width);
		overflow: hidden;
		white-space: nowrap;
	}

	.title {
		overflow: hidden;
		font-size: var(--musify-font-size-medium);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-large);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.artist {
		overflow: hidden;
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-heading-small);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.playback {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--musify-spacing-extra-small);
		flex: 1 1 var(--musify-player-playback-preferred-basis);
		max-width: var(--musify-player-playback-max-width);
		min-width: var(--musify-player-playback-min-width);
	}

	.buttons {
		gap: var(--musify-spacing-large);
	}

	/* Match the visible Figma vectors, independently of Iconify's internal padding. */
	.buttons :global(svg path),
	.current-track :global(button.like-button svg path) {
		transform-box: fill-box;
		transform-origin: center;
	}
	.current-track :global(button.like-button svg path) {
		/* Factor matched to the Figma heart vector; its source artwork size was not recorded. */
		transform: scale(1.1);
	}
	.buttons :global(.shuffle-control svg path) {
		/* Factor matched to the Figma shuffle vector; its source artwork size was not recorded. */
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
		font-size: var(--musify-font-size-small);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-player-progress-line-height);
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

	.device-area {
		display: flex;
		flex: 0 1 var(--musify-player-device-preferred-width);
		flex-direction: column;
		justify-content: center;
		gap: var(--musify-spacing-minimal);
		min-width: var(--musify-player-device-min-width);
	}

	.device {
		justify-content: flex-end;
		gap: var(--musify-spacing-medium);
	}

	.remote-device {
		overflow: hidden;
		color: var(--musify-color-icon-accent);
		font-size: var(--musify-font-size-caption);
		line-height: var(--musify-line-height-medium);
		text-align: right;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.volume-range {
		flex: 1;
		min-width: 0;
	}

	.device-area.unauthenticated {
		flex-basis: var(--musify-player-device-unauthenticated-width);
	}

	.device-area.unauthenticated .volume-range {
		flex: 0 1 var(--musify-player-volume-unauthenticated-width);
		max-width: var(--musify-player-volume-unauthenticated-width);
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
			flex: 0 0 var(--musify-player-compact-cover-size);
			height: var(--musify-player-compact-cover-size);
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

		.playback {
			flex: 0 0 auto;
			align-items: center;
			min-width: 0;
		}

		.buttons {
			justify-content: space-between;
			gap: var(--musify-spacing-extra-small);
		}

		.progress,
		.device-area {
			display: none;
		}
	}
</style>
