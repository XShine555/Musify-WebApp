<script lang="ts">
	import { isPlaceholder } from '#lib/data/placeholders';
	import TrackIdentity from '#lib/components/catalog/TrackIdentity.svelte';
	import TrackMenuButton from '#lib/components/catalog/TrackMenuButton.svelte';
	import type { CatalogTrack } from '#lib/types/music';

	type Props = {
		tracks: readonly CatalogTrack[];
		playbackUnavailable?: boolean;
		compactVisibleCount?: number;
		onSelect: (trackId: string) => void;
	};
	let { tracks, playbackUnavailable = false, compactVisibleCount, onSelect }: Props = $props();
</script>

<div class="songs">
	{#each tracks as track, index (track.id)}
		<div
			class="row"
			data-compact-hidden={compactVisibleCount !== undefined && index >= compactVisibleCount
				? 'true'
				: undefined}
		>
			<button
				type="button"
				class:musify-skeleton={isPlaceholder(track.id)}
				inert={isPlaceholder(track.id)}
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
				<TrackIdentity {track} />
			</button>
			{#if !isPlaceholder(track.id)}
				<span class="menu"><TrackMenuButton title={track.title} /></span>
			{/if}
		</div>
	{/each}
</div>

<style>
	.songs {
		--musify-song-results-grid-template-columns-default: repeat(4, minmax(0, 1fr));
		--musify-song-results-row-height-default: 88px;
		--musify-song-results-cover-size-default: 64px;
		--musify-song-results-gap-default: var(--musify-spacing-medium);
		--musify-song-results-padding-block-default: var(--musify-spacing-small);
		--musify-song-results-padding-inline-default: var(--musify-spacing-small);
		--musify-song-results-fifth-item-margin-top-default: 0px;
		--musify-track-identity-cover-size: var(
			--musify-song-results-cover-size,
			var(--musify-song-results-cover-size-default)
		);

		display: grid;
		grid-template-columns: var(
			--musify-song-results-grid-template-columns,
			var(--musify-song-results-grid-template-columns-default)
		);
		gap: var(--musify-song-results-gap, var(--musify-song-results-gap-default));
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
	/* Off-screen results skip layout and paint; the size keeps the scroll length stable. */
	button {
		box-sizing: border-box;
		content-visibility: auto;
		contain-intrinsic-size: auto
			var(--musify-song-results-row-height, var(--musify-song-results-row-height-default));
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-small);
		height: var(--musify-song-results-row-height, var(--musify-song-results-row-height-default));
		min-width: 0;
		padding-block: var(
			--musify-song-results-padding-block,
			var(--musify-song-results-padding-block-default)
		);
		padding-inline: var(
			--musify-song-results-padding-inline,
			var(--musify-song-results-padding-inline-default)
		);
		padding-inline-end: calc(
			var(--musify-song-results-padding-inline, var(--musify-song-results-padding-inline-default)) +
				var(--musify-icon-button-size-inline) + var(--musify-spacing-extra-small)
		);
		border: 0;
		border-radius: var(--musify-radius-medium);
		background: var(--musify-card-background, var(--musify-color-bg-surface));
		color: var(--musify-color-text-primary);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.row:nth-child(5) {
		margin-block-start: var(
			--musify-song-results-fifth-item-margin-top,
			var(--musify-song-results-fifth-item-margin-top-default)
		);
	}
	button:not(:disabled):focus-visible {
		background: var(--musify-color-bg-hover);
	}
	@media (hover: hover) and (pointer: fine) {
		button:not(:disabled):hover {
			background: var(--musify-color-bg-hover);
		}
	}
	@container application (max-width: 1024px) {
		.songs {
			--musify-song-results-grid-template-columns-default: minmax(0, 1fr);
			--musify-song-results-row-height-default: 72px;
			--musify-song-results-cover-size-default: 48px;
		}
		.row[data-compact-hidden='true'] {
			display: none;
		}
	}
</style>
