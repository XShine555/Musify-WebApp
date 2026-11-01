<script lang="ts">
	import heartIcon from '@iconify-icons/ant-design/heart-outlined';
	import listIcon from '@iconify-icons/ant-design/unordered-list-outlined';
	import monitorIcon from '@iconify-icons/ant-design/desktop-outlined';
	import repeatIcon from '@iconify-icons/ant-design/redo-outlined';
	import shuffleIcon from '@iconify-icons/ant-design/retweet-outlined';
	import skipBackIcon from '@iconify-icons/ant-design/step-backward-outlined';
	import skipForwardIcon from '@iconify-icons/ant-design/step-forward-outlined';
	import volumeIcon from '@iconify-icons/ant-design/sound-outlined';
	import playIcon from '@iconify-icons/ant-design/caret-right-outlined';

	import IconButton from '#lib/components/ui/IconButton.svelte';
	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import EmptyCover from '#lib/components/ui/EmptyCover.svelte';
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
	};

	let {
		track,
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
		playbackUnavailable = false
	}: Props = $props();

	function formatTime(seconds: number): string {
		const wholeSeconds = Math.max(0, Math.floor(seconds));
		const minutes = Math.floor(wholeSeconds / 60);
		const remainingSeconds = String(wholeSeconds % 60).padStart(2, '0');

		return `${minutes}:${remainingSeconds}`;
	}
</script>

<footer aria-label="Playback controls">
	<div class="current-track">
		<div class="cover">
			{#if track?.coverSrc}<CoverImage src={track.coverSrc} loading="eager" />{:else}<EmptyCover
					type="song"
				/>{/if}
		</div>
		<div class="details">
			<span class="title">{track?.title ?? ''}</span>
			<span class="artist">{track?.artist ?? ''}</span>
		</div>
		<IconButton
			label={isLiked ? 'Unlike track' : 'Like track'}
			icon={heartIcon}
			tone="accent"
			aria-pressed={isLiked}
			onclick={actions.onLike}
			disabled={likePending || !track}
		/>
	</div>

	<div class="playback">
		<div class="buttons">
			<IconButton
				label="Shuffle"
				icon={shuffleIcon}
				aria-pressed={isShuffling}
				disabled={!track}
				onclick={actions.onShuffle}
			/>
			<IconButton
				label="Previous track"
				icon={skipBackIcon}
				disabled={!track}
				onclick={actions.onPrevious}
			/>
			<IconButton
				label={isPlaying ? 'Pause' : 'Play'}
				icon={playIcon}
				variant="play"
				aria-pressed={isPlaying}
				disabled={!track || playbackUnavailable}
				onclick={actions.onPlay}
			/>
			<IconButton
				label="Next track"
				icon={skipForwardIcon}
				disabled={!track}
				onclick={actions.onNext}
			/>
			<IconButton
				label="Repeat"
				icon={repeatIcon}
				aria-pressed={isRepeating}
				disabled={!track}
				onclick={actions.onRepeat}
			/>
		</div>
		<div class="progress">
			<span>{formatTime(positionSeconds)}</span>
			<div class="progress-range">
				<RangeSlider
					label="Playback position"
					max={durationSeconds}
					disabled={!track}
					bind:value={positionSeconds}
					onchange={(event) => actions.onSeek(event.currentTarget.valueAsNumber)}
				/>
			</div>
			<span>{formatTime(durationSeconds)}</span>
		</div>
	</div>

	<div class="device">
		<IconButton
			label="Playback device"
			icon={monitorIcon}
			disabled={pendingActions}
			onclick={actions.onDevice}
		/>
		<IconButton
			label={isMuted ? 'Unmute' : 'Mute'}
			icon={volumeIcon}
			aria-pressed={isMuted}
			onclick={actions.onMute}
		/>
		<div class="volume-range">
			<RangeSlider
				label="Volume level"
				variant="volume"
				max={1}
				step={0.01}
				bind:value={volume}
				oninput={(event) => actions.onVolume(event.currentTarget.valueAsNumber)}
			/>
		</div>
		<IconButton label="Open queue" icon={listIcon} disabled={!track} onclick={actions.onQueue} />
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
		height: 96px;
		padding: var(--musify-spacing-small) var(--musify-spacing-triple-extra-large)
			var(--musify-spacing-small) var(--musify-spacing-large);
		background: var(--musify-color-bg-player);
	}

	.current-track,
	.buttons,
	.progress,
	.device {
		display: flex;
		align-items: center;
	}

	.current-track {
		gap: var(--musify-spacing-small);
	}

	.cover {
		width: 60px;
		height: 60px;
		overflow: hidden;
		border-radius: 10px;
		background: var(--musify-color-bg-image-placeholder);
	}

	.details {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-minimal);
		width: 98px;
		overflow: hidden;
		white-space: nowrap;
	}

	.title {
		font-size: var(--musify-font-size-navigation);
		font-weight: 500;
		line-height: var(--musify-line-height-size21);
	}

	.artist {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-extra-small);
		line-height: var(--musify-line-height-medium);
	}

	.playback {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--musify-spacing-extra-small);
		width: 346px;
		flex-shrink: 0;
	}

	.buttons {
		gap: var(--musify-spacing-extra-large);
	}

	.progress {
		gap: var(--musify-spacing-medium);
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-caption);
		font-weight: 500;
		line-height: 14px;
	}

	.progress-range {
		width: 272px;
		flex-shrink: 0;
	}

	.device {
		gap: var(--musify-spacing-medium);
	}

	.volume-range {
		width: 115px;
	}
</style>
