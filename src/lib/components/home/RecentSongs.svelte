<script lang="ts">
	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import EmptyCover from '#lib/components/ui/EmptyCover.svelte';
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
					<span class="cover" aria-hidden="true">
						{#if track.coverSrc}
							<CoverImage src={track.coverSrc} />
						{:else}
							<EmptyCover type="song" />
						{/if}
					</span>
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
		height: 35.15418243408203px;
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-heading-medium);
		font-weight: 600;
		line-height: var(--musify-line-height-size28);
		letter-spacing: var(--musify-letter-spacing-tight02);
	}

	p {
		height: 21.343612670898438px;
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-label);
		font-weight: 400;
		line-height: normal;
	}

	.items {
		display: flex;
		flex-wrap: wrap;
		gap: var(--musify-spacing-large) var(--musify-spacing-small);
	}

	button {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-small);
		width: 272px;
		height: 55px;
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--musify-color-text-primary);
		font: inherit;
		text-align: left;
	}

	.cover {
		flex: 0 0 55px;
		height: 55px;
		border-radius: 10px;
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
		font-size: var(--musify-font-size-label);
		font-weight: 500;
		line-height: var(--musify-line-height-heading-small);
	}

	.artist {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-caption);
		line-height: var(--musify-line-height-medium);
	}

	.title,
	.artist {
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}

	@container application (max-width: 1024px) {
		h2 {
			height: 28px;
		}
		p {
			height: 17px;
		}
		.items {
			gap: var(--musify-spacing-medium) var(--musify-spacing-extra-large);
		}
	}
</style>
