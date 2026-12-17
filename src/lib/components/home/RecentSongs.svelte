<script lang="ts">
	import { isPlaceholder } from '#lib/data/placeholders';
	import TrackIdentity from '#lib/components/catalog/TrackIdentity.svelte';
	import TrackMenuButton from '#lib/components/catalog/TrackMenuButton.svelte';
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
				<div class="row">
					<button
						type="button"
						class:musify-skeleton={isPlaceholder(track.id)}
						inert={isPlaceholder(track.id)}
						data-context-menu-kind="track"
						data-track-id={track.id}
						data-track-title={track.title}
						data-track-artist={track.artist}
						data-track-duration="0"
						data-track-cover={track.coverSrc ?? ''}
						onclick={() => onSelect(track.id)}
						aria-label={`Play ${track.title} by ${track.artist}`}
					>
						<TrackIdentity {track} coverSize="small" />
					</button>
					{#if !isPlaceholder(track.id)}
						<span class="menu"><TrackMenuButton title={track.title} /></span>
					{/if}
				</div>
			{/each}
		</div>
	</section>
{/if}

<style>
	.recent {
		--musify-recent-heading-width: 224px;
		--musify-recent-heading-height: 28px;
		--musify-recent-description-height: 21.343612670898438px;
		--musify-recent-row-width: 389px;
		--musify-recent-column-min-width-compact: 280px;
		--musify-recent-row-height: 88px;
		--musify-recent-row-height-compact: 72px;
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-small);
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
		width: var(--musify-recent-heading-width);
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-heading-medium);
		font-weight: var(--musify-font-weight-semi-bold);
		line-height: var(--musify-line-height-size28);
		letter-spacing: var(--musify-letter-spacing-tight02);
		height: var(--musify-recent-heading-height);
	}

	p {
		height: var(--musify-recent-description-height);
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-label);
		font-weight: var(--musify-font-weight-regular);
		line-height: normal;
	}

	.items {
		display: grid;
		grid-template-columns: repeat(
			auto-fill,
			minmax(min(100%, var(--musify-recent-row-width)), 1fr)
		);
		gap: var(--musify-spacing-medium);
	}

	.row {
		position: relative;
		min-width: 0;
	}

	.menu {
		position: absolute;
		inset-inline-end: var(--musify-spacing-small);
		top: 50%;
		display: flex;
		transform: translateY(-50%);
	}

	button {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-small);
		width: 100%;
		height: var(--musify-recent-row-height);
		padding: var(--musify-spacing-small);
		padding-inline-end: calc(
			var(--musify-spacing-small) + var(--musify-icon-button-size-inline) +
				var(--musify-spacing-extra-small)
		);
		border: 0;
		border-radius: var(--musify-radius-medium);
		background: var(--musify-card-background, var(--musify-color-bg-surface));
		color: var(--musify-color-text-primary);
		font: inherit;
		text-align: left;
	}

	button:focus-visible {
		background: var(--musify-color-bg-hover);
	}
	@media (hover: hover) and (pointer: fine) {
		button:hover {
			background: var(--musify-color-bg-hover);
		}
	}

	@container application (max-width: 1024px) {
		.items {
			grid-template-columns: repeat(
				auto-fit,
				minmax(min(100%, var(--musify-recent-column-min-width-compact)), 1fr)
			);
			gap: var(--musify-spacing-medium);
		}

		p {
			height: var(--musify-recent-description-height);
		}

		button {
			height: var(--musify-recent-row-height-compact);
		}
	}
</style>
