<script lang="ts">
	import { getContext } from 'svelte';
	import Icon from '@iconify/svelte';
	import closeIcon from '@iconify-icons/material-symbols/close';

	import TrackIdentity from '#lib/components/catalog/TrackIdentity.svelte';
	import InfiniteScrollTrigger from '#lib/components/ui/InfiniteScrollTrigger.svelte';
	import { MUSIC_MENU_CONTEXT, type MusicMenu } from '#lib/collections/music-menu.svelte.ts';
	import type { ArtworkSize } from '#lib/data/artwork';
	import { isPlaceholder } from '#lib/data/placeholders';
	import { formatAddedDate, formatTrackDuration } from '#lib/data/tracks';
	import { PLAYBACK_CONTEXT, type PlaybackSession } from '#lib/player/session.svelte.ts';
	import type { CatalogTrack } from '#lib/types/music';
	import { resolveHref } from '#lib/utils/resolve-href';

	type Props = {
		tracks: readonly CatalogTrack[];
		/** Names the table, such as "Favorite songs". */
		label: string;
		coverSize?: ArtworkSize;
		/** The playlist that lists the songs, and whether the viewer may take them out of it. */
		playlist?: { id: string; canRemove: boolean };
		onSelect: (index: number) => void;
		/** Without it, the rows have no remove button. */
		onRemove?: (trackId: string) => void;
		isRemovalDisabled?: boolean;
		/** Adds the column with the date each song entered the list. */
		showsAddedDate?: boolean;
	};

	const VISIBLE_BATCH_SIZE = 25;

	let {
		tracks,
		label,
		coverSize = 'medium',
		playlist,
		onSelect,
		onRemove,
		isRemovalDisabled = false,
		showsAddedDate = false
	}: Props = $props();

	const musicMenu = getContext<MusicMenu>(MUSIC_MENU_CONTEXT);
	const playback = getContext<PlaybackSession>(PLAYBACK_CONTEXT);
	let visibleCount = $state(VISIBLE_BATCH_SIZE);

	// The whole collection is already loaded; rows are drawn in batches as the reader scrolls, so a
	// long collection never mounts every row at once.
	const visibleTracks = $derived(tracks.slice(0, visibleCount));
	const activeTrackId = $derived(playback.snapshot?.currentTrack?.id);
	const collectionName = $derived(playlist ? 'playlist' : 'favorites');
</script>

<div class="collection-table" class:with-added-date={showsAddedDate}>
	<div class="table-scroll">
		<table class="musify-data-table" aria-label={label}>
			<colgroup
				><col class="number-column" /><col /><col class="album-column" />{#if showsAddedDate}<col
						class="added-column"
					/>{/if}<col class="duration-column" /><col class="actions-column" /></colgroup
			>
			<thead
				><tr
					><th scope="col"><span class="musify-visually-hidden">#</span></th><th
						scope="col"
						class="title">Title</th
					><th scope="col" class="album">Album</th>{#if showsAddedDate}<th scope="col" class="added"
							>Added</th
						>{/if}<th scope="col">Duration</th><th scope="col"
						><span class="musify-visually-hidden">Actions</span></th
					></tr
				></thead
			>
			<tbody>
				{#each visibleTracks as track, index (track.id)}
					<tr
						class:active={track.id === activeTrackId}
						class:musify-skeleton={isPlaceholder(track.id)}
						inert={isPlaceholder(track.id)}
						{@attach musicMenu.opens(() => ({ kind: 'track', track, playlist }))}
					>
						<td class="number"><span data-bone="text">{index + 1}</span></td>
						<td class="title">
							<button
								class="song"
								type="button"
								aria-label={`Play ${track.title} by ${track.artist}`}
								onclick={() => onSelect(index)}
							>
								<TrackIdentity {track} density="compact" {coverSize} />
							</button>
						</td>
						<td class="album">
							<span data-bone="text">
								{#each track.albums ?? [] as album, albumIndex (album.id)}
									{albumIndex > 0 ? ', ' : ''}<a
										class="album-link"
										href={resolveHref(`/albums/${encodeURIComponent(album.id)}`)}>{album.title}</a
									>
								{:else}
									-
								{/each}
							</span>
						</td>
						{#if showsAddedDate}
							<td class="added"
								><time data-bone="text" datetime={track.addedAt}
									>{formatAddedDate(track.addedAt)}</time
								></td
							>
						{/if}
						<td class="duration"
							><span data-bone="text">{formatTrackDuration(track.durationSeconds)}</span></td
						>
						<td class="actions">
							<span class="row-actions">
								{#if onRemove}
									<button
										class="remove"
										data-bone="shape"
										type="button"
										aria-label={`Remove ${track.title} from ${collectionName}`}
										disabled={isRemovalDisabled}
										onclick={() => onRemove(track.id)}
									>
										<Icon class="remove-icon" icon={closeIcon} />
									</button>
								{/if}
							</span>
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
	<InfiniteScrollTrigger
		hasMore={visibleCount < tracks.length}
		isLoading={false}
		hasError={false}
		onLoadMore={() => (visibleCount += VISIBLE_BATCH_SIZE)}
		onRetry={() => (visibleCount += VISIBLE_BATCH_SIZE)}
	/>
</div>

<style>
	.collection-table {
		--musify-song-table-mobile-number-width: 28px;
		--musify-song-table-remove-button-size: var(--musify-icon-action-size);
		--musify-song-table-remove-icon-size: 16px;

		box-sizing: border-box;
		width: 100%;
		min-width: 0;
	}
	.table-scroll {
		align-self: stretch;
		min-width: 0;
		overflow: visible;
	}
	/* Table columns treat max() of a percentage and a length as auto, so each width is one plain value. */
	.number-column {
		width: calc(var(--musify-data-table-cell-padding) + 4ch);
	}
	.album-column {
		width: 38%;
	}
	.with-added-date .album-column {
		width: 26%;
	}
	.added-column {
		width: 14%;
	}
	.duration-column {
		width: 11.5%;
	}
	.actions-column {
		width: 10.5%;
	}
	th,
	td {
		text-align: center;
	}
	tbody tr.active td {
		background: var(--musify-color-bg-hover);
	}
	tbody tr:hover,
	tbody tr:hover .song {
		cursor: pointer;
	}
	th:first-child,
	td:first-child {
		padding-inline-end: 0;
	}
	.title,
	.album {
		text-align: left;
	}
	.album-link {
		color: inherit;
		text-decoration: none;
	}
	.album-link:hover {
		color: var(--musify-color-accent-primary);
		text-decoration: underline;
	}
	.title {
		padding-inline-start: var(--musify-spacing-small);
	}
	button {
		border: 0;
		background: transparent;
		color: inherit;
		font: inherit;
	}
	.song {
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-medium);
		width: 100%;
		padding: 0;
		text-align: left;
		cursor: pointer;
	}
	.row-actions {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: var(--musify-spacing-extra-small);
	}
	.remove {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: var(--musify-song-table-remove-button-size);
		height: var(--musify-song-table-remove-button-size);
		padding: 0;
		border-radius: var(--musify-radius-fully-rounded);
		cursor: pointer;
		opacity: 0;
	}
	tbody tr:hover .remove,
	tbody tr:is(:focus-visible, :has(:focus-visible)) .remove {
		opacity: 1;
	}
	@media (hover: none) {
		.remove {
			opacity: 1;
		}
	}
	.remove:not(:disabled):hover {
		background: var(--musify-color-bg-on-raised);
	}
	button:disabled {
		cursor: default;
	}
	.remove :global(.remove-icon) {
		width: var(--musify-song-table-remove-icon-size);
		height: var(--musify-song-table-remove-icon-size);
	}
	/* At compact widths each row is one card: its number, song and duration. The song button covers
	   the whole card. Off-screen rows skip layout and paint; the size keeps the scroll length stable. */
	@container application (max-width: 1024px) {
		table,
		tbody {
			display: block;
		}
		thead,
		colgroup,
		.album,
		.added,
		.actions {
			display: none;
		}
		tbody {
			--musify-track-identity-cover-size: var(--musify-data-table-compact-cover-size);
			display: flex;
			flex-direction: column;
			gap: var(--musify-data-table-row-gap);
		}
		tbody tr {
			position: relative;
			box-sizing: border-box;
			content-visibility: auto;
			contain-intrinsic-size: auto var(--musify-data-table-compact-row-min-height);
			display: flex;
			align-items: center;
			gap: var(--musify-spacing-small);
			min-height: var(--musify-data-table-compact-row-min-height);
			padding: var(--musify-data-table-compact-row-padding);
			padding-inline-end: calc(
				var(--musify-spacing-small) + var(--musify-icon-button-size-inline) +
					var(--musify-spacing-extra-small)
			);
			border-radius: var(--musify-radius-medium);
			background: var(--musify-color-bg-raised);
		}
		tbody tr:hover,
		tbody tr.active {
			background: var(--musify-color-bg-hover);
		}
		tbody td {
			height: auto;
			padding: 0;
			border-radius: 0;
			background: none;
			font-size: var(--musify-font-size-small);
		}
		tbody .number {
			flex: 0 0 var(--musify-song-table-mobile-number-width);
		}
		tbody .title {
			flex: 1;
		}
		tbody .duration {
			flex: none;
		}
		.song {
			color: var(--musify-color-text-primary);
		}
		.song::after {
			position: absolute;
			inset: 0;
			border-radius: var(--musify-radius-medium);
			content: '';
		}
		.song:focus-visible {
			outline: none;
		}
		.song:focus-visible::after {
			outline: var(--musify-focus-ring-width) solid var(--musify-color-accent-primary);
		}
	}
	@container application (min-width: 1025px) {
		.collection-table {
			display: flex;
			flex: 1;
			flex-direction: column;
		}
	}
</style>
