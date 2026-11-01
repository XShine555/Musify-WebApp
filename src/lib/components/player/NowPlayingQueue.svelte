<script lang="ts">
	import heartIcon from '@iconify-icons/ant-design/heart-outlined';
	import closeIcon from '@iconify-icons/ant-design/close-outlined';

	import IconButton from '#lib/components/ui/IconButton.svelte';
	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import EmptyCover from '#lib/components/ui/EmptyCover.svelte';
	import type { PlaybackTrack } from '#lib/types/music';

	type Props = {
		currentTrack: PlaybackTrack;
		tracks: readonly PlaybackTrack[];
		isLiked: boolean;
		onClose: () => void;
		onLike: () => void;
		likePending?: boolean;
	};

	let { currentTrack, tracks, isLiked, onClose, onLike, likePending = false }: Props = $props();
</script>

<aside aria-label="Now playing queue" data-scrollbar="hidden">
	<div class="header">
		<h2>NOW PLAYING</h2>
		<IconButton label="Close queue" icon={closeIcon} onclick={onClose} />
	</div>

	<div class="current-cover">
		{#if currentTrack.coverSrc}<CoverImage
				src={currentTrack.coverSrc}
				loading="eager"
			/>{:else}<EmptyCover type="song" />{/if}
	</div>
	<div class="current-details">
		<div class="current-text">
			<h3>{currentTrack.title}</h3>
			<p>{currentTrack.artist}</p>
		</div>
		<IconButton
			label={isLiked ? 'Unlike current track' : 'Like current track'}
			icon={heartIcon}
			tone="accent"
			aria-pressed={isLiked}
			onclick={onLike}
			disabled={likePending}
		/>
	</div>

	<hr />
	<h4>UP NEXT</h4>
	{#each tracks as track (track.id)}
		<div
			class="queue-item"
			data-context-menu-kind="track"
			data-track-id={track.id}
			data-track-title={track.title}
			data-track-artist={track.artist}
			data-track-duration="0"
			data-track-cover={track.coverSrc ?? ''}
		>
			<div class="cover">
				{#if track.coverSrc}<CoverImage src={track.coverSrc} />{:else}<EmptyCover
						type="song"
					/>{/if}
			</div>
			<div class="track-details">
				<span class="title">{track.title}</span>
				<span class="artist">{track.artist}</span>
			</div>
		</div>
	{/each}
</aside>

<style>
	aside {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-medium);
		width: 285px;
		max-height: 100%;
		padding: var(--musify-spacing-large) var(--musify-spacing-medium);
		border-radius: 19px;
		background: var(--musify-color-bg-surface);
		overflow-y: auto;
		overscroll-behavior-y: contain;
	}

	aside > * {
		flex-shrink: 0;
	}

	.header,
	.current-details {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--musify-spacing-medium);
	}

	h2,
	h3,
	h4,
	p {
		margin: 0;
	}

	h2 {
		color: var(--musify-color-accent-primary);
		font-size: var(--musify-font-size-small);
		font-weight: 500;
		line-height: var(--musify-line-height-large);
		letter-spacing: var(--musify-letter-spacing-wide04);
	}

	.current-cover {
		height: 247px;
		overflow: hidden;
		border-radius: 15px;
		background: var(--musify-color-bg-image-placeholder);
	}

	.current-text,
	.track-details {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-extra-small);
	}

	h3 {
		font-size: var(--musify-font-size-heading-small);
		font-weight: 600;
		line-height: var(--musify-line-height-metric);
	}

	p {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-label);
		line-height: 17px;
	}

	hr {
		width: 100%;
		height: 1px;
		margin: 0;
		border: 0;
		background: var(--musify-color-border-subtle);
	}

	h4 {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-caption);
		font-weight: 500;
		line-height: var(--musify-line-height-medium);
		letter-spacing: var(--musify-letter-spacing-wide04);
	}

	.queue-item {
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-compact);
	}

	.cover {
		width: 46px;
		height: 46px;
		flex-shrink: 0;
		overflow: hidden;
		border-radius: 9px;
		background: var(--musify-color-bg-image-placeholder);
	}

	.title {
		font-size: var(--musify-font-size-extra-small);
		font-weight: 500;
		line-height: var(--musify-line-height-medium);
	}

	.artist {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-caption);
		line-height: var(--musify-line-height-medium);
	}
</style>
