<script lang="ts">
	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import type { PlaybackTrack } from '#lib/types/music';

	type Props = {
		tracks: readonly PlaybackTrack[];
		onSelect: (trackId: string) => void;
		title?: string;
		subtitle?: string;
	};

	let {
		tracks,
		onSelect,
		title = 'Listen again',
		subtitle = 'Pick up where you left off.'
	}: Props = $props();
</script>

{#if tracks.length > 0}
	<section class="recent" aria-label={title}>
		<header>
			<h2>{title}</h2>
			<p>{subtitle}</p>
		</header>

		<div class="items">
			{#each tracks as track (track.id)}
				<button
					type="button"
					data-context-menu-kind="track"
					data-track-id={track.id}
					data-track-title={track.title}
					data-track-artist={track.artist}
					data-track-duration="0"
					data-track-cover={track.coverSrc ?? ''}
					onclick={() => onSelect(track.id)}
					aria-label={`Play ${track.title} by ${track.artist}`}
				>
					<span class="cover" aria-hidden="true"><CoverImage src={track.coverSrc} /></span>
					<span class="details">
						<span class="title">{track.title}</span>
						<span class="artist">{track.artist}</span>
					</span>
				</button>
			{/each}
		</div>
	</section>
{/if}

<style>
	.recent {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-small);
		font-family: var(--musify-font-family-dm-sans), sans-serif;
	}

	header {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
	}

	h2,
	p {
		margin: 0;
	}

	h2 {
		width: 224px;
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-heading-medium);
		font-weight: 600;
		line-height: var(--musify-line-height-size28);
		letter-spacing: var(--musify-letter-spacing-tight02);
		height: 28px;
	}

	p {
		height: 21.343612670898438px;
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-label);
		font-weight: 400;
		line-height: normal;
	}

	.items {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 389px), 389px));
		gap: var(--musify-spacing-medium);
	}

	button {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-small);
		width: 100%;
		max-width: 389px;
		height: 88px;
		padding: var(--musify-spacing-small);
		border: 0;
		border-radius: var(--musify-radius-medium);
		background: var(--musify-color-bg-surface);
		color: var(--musify-color-text-primary);
		font: inherit;
		text-align: left;
	}

	button:focus-visible {
		background: var(--musify-color-bg-raised);
	}
	@media (hover: hover) and (pointer: fine) {
		button:hover {
			background: var(--musify-color-bg-raised);
		}
	}

	.cover {
		flex: 0 0 64px;
		height: 64px;
		border-radius: var(--musify-radius-small);
		overflow: hidden;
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
		.items {
			column-gap: var(--musify-spacing-extra-large);
		}

		p {
			height: 17px;
		}
	}

	@container application (max-width: 768px) {
		p {
			height: 21.343612670898438px;
		}
		.items {
			column-gap: 0;
			grid-template-columns: minmax(0, 1fr);
		}

		button {
			width: 100%;
			max-width: none;
			height: 72px;
		}

		.cover {
			flex-basis: 48px;
			height: 48px;
		}
	}
</style>
