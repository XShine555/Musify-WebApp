<script lang="ts">
	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import type { CatalogTrack } from '#lib/types/music';

	type Props = {
		tracks: readonly CatalogTrack[];
		playbackUnavailable?: boolean;
		onSelect: (trackId: string) => void;
	};
	let { tracks, playbackUnavailable = false, onSelect }: Props = $props();
</script>

<div class="songs">
	{#each tracks as track, index (`${track.id}-${index}`)}
		<button
			type="button"
			data-context-menu-kind="track"
			data-track-id={track.id}
			data-track-title={track.title}
			data-track-artist={track.artist}
			data-track-duration={track.durationSeconds}
			data-track-cover={track.coverSrc ?? ''}
			data-playback-available={track.playbackAvailable !== false && !playbackUnavailable}
			disabled={playbackUnavailable || track.playbackAvailable === false}
			onclick={() => onSelect(track.id)}
			aria-label={`Play ${track.title} by ${track.artist}`}
		>
			<span class="cover" aria-hidden="true">
				<CoverImage src={track.coverSrc} />
			</span>
			<span class="details"
				><span class="title">{track.title}</span><span class="artist">{track.artist}</span></span
			>
		</button>
	{/each}
</div>

<style>
	.songs {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: var(--musify-spacing-medium);
	}
	button {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-small);
		height: 88px;
		min-width: 0;
		padding: var(--musify-spacing-small);
		border: 0;
		border-radius: var(--musify-radius-medium);
		background: var(--musify-color-bg-surface);
		color: var(--musify-color-text-primary);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	button:not(:disabled):focus-visible {
		background: var(--musify-color-bg-raised);
	}
	@media (hover: hover) and (pointer: fine) {
		button:not(:disabled):hover {
			background: var(--musify-color-bg-raised);
		}
	}
	.cover {
		display: block;
		flex: 0 0 64px;
		width: 64px;
		height: 64px;
		overflow: hidden;
		border-radius: var(--musify-radius-small);
		background: var(--musify-color-bg-image-placeholder);
	}
	.details {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-extra-small);
		min-width: 0;
	}
	.title {
		font-size: var(--musify-font-size-medium);
		font-weight: 500;
		line-height: var(--musify-line-height-size21);
	}
	.artist {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-label);
		line-height: 17px;
	}
	.title,
	.artist {
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}
	@container application (max-width: 1024px) {
		.songs {
			grid-template-columns: minmax(0, 1fr);
		}
		button {
			height: 72px;
		}
		.cover {
			flex-basis: 48px;
			width: 48px;
			height: 48px;
		}
	}
</style>
