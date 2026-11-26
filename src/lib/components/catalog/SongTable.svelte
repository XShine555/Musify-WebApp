<script lang="ts">
	import Icon from '@iconify/svelte';
	import closeIcon from '@iconify-icons/material-symbols/close';
	import searchIcon from '@iconify-icons/ant-design/search-outlined';

	import TrackIdentity from '#lib/components/catalog/TrackIdentity.svelte';
	import SearchField from '#lib/components/ui/SearchField.svelte';
	import SelectField from '#lib/components/ui/SelectField.svelte';
	import TablePagination from '#lib/components/catalog/TablePagination.svelte';

	import type { ArtworkSize } from '#lib/data/artwork';
	import { formatTrackDuration } from '#lib/data/tracks';
	import type { CatalogTrack } from '#lib/types/music';

	type Props = {
		tracks: readonly CatalogTrack[];
		removalPending: boolean;
		collectionKind?: 'favorites' | 'playlist' | 'mix';
		showRemove?: boolean;
		showToolbar?: boolean;
		coverSize?: ArtworkSize;
		playlistId?: string;
		canRemoveFromPlaylist?: boolean;
		activeTrackId?: string | null;
		playbackUnavailable?: boolean;
		onSelect: (index: number) => void;
		onRemove?: (trackId: string) => void;
	};
	let {
		tracks,
		removalPending,
		collectionKind = 'favorites',
		showRemove = true,
		showToolbar = true,
		coverSize = 'medium',
		playlistId,
		canRemoveFromPlaylist = false,
		activeTrackId = null,
		playbackUnavailable = false,
		onSelect,
		onRemove = () => {}
	}: Props = $props();
	let query = $state('');
	let sort = $state('recent');
	let pageNumber = $state(1);

	const orderedTracks = $derived.by(() => {
		const normalizedQuery = query.trim().toLocaleLowerCase();
		const items = tracks
			.map((track, index) => ({ track, index }))
			.filter(({ track }) =>
				`${track.title} ${track.artist}`.toLocaleLowerCase().includes(normalizedQuery)
			);
		if (sort === 'title') {
			items.sort((first, second) => first.track.title.localeCompare(second.track.title));
		}

		if (sort === 'duration') {
			items.sort((first, second) => first.track.durationSeconds - second.track.durationSeconds);
		}

		return items;
	});
	const currentPage = $derived(
		Math.min(pageNumber, Math.max(1, Math.ceil(orderedTracks.length / 8)))
	);

	const visibleTracks = $derived(orderedTracks.slice((currentPage - 1) * 8, currentPage * 8));
</script>

<div class="collection-table" data-presentation={collectionKind}>
	<div class="mobile-list">
		{#if showToolbar}
			<SearchField
				label={collectionKind === 'mix' ? 'Search songs in this mix' : 'Search collection songs'}
				placeholder={collectionKind === 'favorites'
					? 'Search liked songs…'
					: collectionKind === 'mix'
						? 'Search this mix…'
						: 'Search this playlist…'}
				icon={searchIcon}
				variant="table"
				bind:value={query}
			/>
		{/if}
		<div class="mobile-items">
			{#each orderedTracks as { track, index }, rowIndex (track.id)}
				<button
					class:active={track.id === activeTrackId}
					type="button"
					data-context-menu-kind="track"
					data-playlist-id={collectionKind === 'playlist' ? playlistId : undefined}
					data-playlist-removable={collectionKind === 'playlist'
						? canRemoveFromPlaylist
						: undefined}
					data-track-id={track.id}
					data-track-title={track.title}
					data-track-artist={track.artist}
					data-track-duration={track.durationSeconds}
					data-track-cover={track.coverSrc ?? ''}
					data-playback-available={!playbackUnavailable}
					aria-disabled={playbackUnavailable}
					onclick={() => {
						if (!playbackUnavailable) {
							onSelect(index);
						}
					}}
				>
					<span class="mobile-number">{rowIndex + 1}</span>
					<TrackIdentity {track} density="compact" {coverSize} />
					<span class="mobile-duration">{formatTrackDuration(track.durationSeconds)}</span>
				</button>
			{/each}
		</div>
	</div>
	<div class="desktop-table">
		{#if showToolbar}
			<div class="toolbar">
				<SearchField
					label={collectionKind === 'mix' ? 'Search songs in this mix' : 'Search collection songs'}
					placeholder={collectionKind === 'favorites'
						? 'Search your favorite songs…'
						: collectionKind === 'mix'
							? 'Search songs in this mix…'
							: 'Search songs in this playlist…'}
					icon={searchIcon}
					variant="table"
					bind:value={query}
					oninput={() => (pageNumber = 1)}
				/>
				<SelectField label="Sort songs" bind:value={sort} onchange={() => (pageNumber = 1)}
					><option value="recent">Most recent</option><option value="title">Title A-Z</option
					><option value="duration">Duration</option></SelectField
				>
			</div>
		{/if}
		<div class="table-scroll">
			<table
				aria-label={collectionKind === 'playlist'
					? 'Playlist songs'
					: collectionKind === 'mix'
						? 'Mix songs'
						: 'Favorite songs'}
			>
				<colgroup
					><col class="number-column" /><col class="title-column" /><col class="album-column" /><col
						class="added-column"
					/><col class="duration-column" /><col class="actions-column" /></colgroup
				>
				<thead
					><tr
						><th scope="col">#</th><th scope="col" class="title">Title</th><th
							scope="col"
							class="album">Album</th
						><th scope="col" class="added">Added</th><th scope="col">Duration</th><th scope="col"
							>Actions</th
						></tr
					></thead
				>
				<tbody>
					{#each visibleTracks as { track, index }, rowIndex (track.id)}
						<tr
							class:active={track.id === activeTrackId}
							data-context-menu-kind="track"
							data-playlist-id={collectionKind === 'playlist' ? playlistId : undefined}
							data-playlist-removable={collectionKind === 'playlist'
								? canRemoveFromPlaylist
								: undefined}
							data-track-id={track.id}
							data-track-title={track.title}
							data-track-artist={track.artist}
							data-track-duration={track.durationSeconds}
							data-track-cover={track.coverSrc ?? ''}
							data-playback-available={!playbackUnavailable}
						>
							<td>{(currentPage - 1) * 8 + rowIndex + 1}</td>
							<td class="title">
								<button
									class="song"
									type="button"
									aria-disabled={playbackUnavailable}
									aria-label={`Play ${track.title} by ${track.artist}`}
									onclick={() => {
										if (!playbackUnavailable) {
											onSelect(index);
										}
									}}
								>
									<TrackIdentity {track} density="compact" {coverSize} />
								</button>
							</td>
							<td class="album" aria-label="Album unavailable">-</td>
							<td class="added" aria-label="Added date unavailable"></td>
							<td>{formatTrackDuration(track.durationSeconds)}</td>
							<td>
								{#if showRemove}
									<button
										class="remove"
										type="button"
										aria-label={`Remove ${track.title} from ${collectionKind}`}
										disabled={removalPending}
										onclick={() => onRemove(track.id)}
									>
										<Icon class="remove-icon" icon={closeIcon} />
									</button>
								{/if}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		{#if orderedTracks.length > 8}<TablePagination
				total={orderedTracks.length}
				bind:page={pageNumber}
			/>{/if}
	</div>
</div>

<style>
	.mobile-list {
		display: none;
	}
	.desktop-table {
		display: contents;
	}
	@container application (max-width: 1024px) {
		.desktop-table {
			display: none;
		}
		.mobile-list {
			display: flex;
			flex-direction: column;
			gap: var(--musify-spacing-small);
		}
		.collection-table[data-presentation] {
			overflow: visible;
			border-radius: 0;
			background: transparent;
		}
		.mobile-items {
			display: flex;
			flex-direction: column;
			gap: var(--musify-spacing-extra-small);
		}
		.mobile-items button {
			box-sizing: border-box;
			display: flex;
			align-items: center;
			gap: var(--musify-spacing-small);
			width: 100%;
			min-width: 0;
			height: var(--musify-song-table-mobile-row-height);
			padding: 0 var(--musify-spacing-medium) 0 var(--musify-spacing-extra-small);
			border: 0;
			border-radius: var(--musify-radius-medium);
			background: var(--musify-color-bg-surface);
			color: var(--musify-color-text-primary);
			font: inherit;
			text-align: left;
			cursor: pointer;
		}
		.mobile-items button:hover,
		.mobile-items button.active {
			background: var(--musify-color-bg-raised);
		}
		.mobile-items button > :global(*:nth-child(2)) {
			flex: 1;
			min-width: 0;
		}
		.mobile-number {
			flex: 0 0 var(--musify-song-table-mobile-number-width);
			color: var(--musify-color-text-secondary);
			font-size: var(--musify-font-size-small);
			text-align: center;
		}
		.mobile-duration {
			flex: none;
			color: var(--musify-color-text-secondary);
			font-size: var(--musify-font-size-small);
		}
	}
	.collection-table {
		--musify-song-table-toolbar-min-height: 72px;
		--musify-song-table-header-height: 40px;
		--musify-song-table-row-height: 72px;
		--musify-song-table-mobile-row-height: 72px;
		--musify-song-table-mobile-number-width: 28px;
		--musify-song-table-remove-button-size: 32px;
		--musify-song-table-remove-icon-size: 16px;
		--musify-song-table-divider-width: 1px;
		--musify-song-table-title-padding-inline: var(--musify-spacing-medium);
		--musify-song-table-search-min-width: 240px;
		--musify-song-table-sort-min-width: 140px;

		box-sizing: border-box;
		width: 100%;
		min-width: 0;
		overflow: clip;
		border-radius: var(--musify-radius-large);
		background: var(--musify-section-background, var(--musify-color-bg-surface));
	}
	.toolbar {
		display: grid;
		grid-template-columns:
			minmax(var(--musify-song-table-search-min-width), 1fr)
			minmax(var(--musify-song-table-sort-min-width), 284fr);
		align-items: center;
		gap: var(--musify-spacing-medium);
		min-height: var(--musify-song-table-toolbar-min-height);
	}
	.table-scroll {
		align-self: stretch;
		min-width: 0;
		overflow: visible;
	}
	table {
		width: 100%;
		min-width: 0;
		border-collapse: separate;
		border-spacing: 0;
		table-layout: fixed;
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
	}
	.number-column {
		width: 4%;
	}
	.title-column {
		width: 36%;
	}
	.album-column {
		width: 22.5%;
	}
	.added-column {
		width: 15.5%;
	}
	.duration-column {
		width: 11.5%;
	}
	.actions-column {
		width: 10.5%;
	}
	th,
	td {
		box-sizing: border-box;
		padding: 0;
		text-align: center;
	}
	th {
		height: var(--musify-song-table-header-height);
		background: transparent;
		font-size: var(--musify-font-size-label);
		font-weight: var(--musify-font-weight-regular);
	}
	td {
		height: var(--musify-song-table-row-height);
		border-bottom: var(--musify-song-table-divider-width) solid var(--musify-color-border-subtle);
	}
	tbody tr:hover td,
	tbody tr:focus-within td {
		background: var(--musify-color-bg-hover);
	}
	tbody tr:hover,
	tbody tr:hover .song {
		cursor: pointer;
	}
	tbody tr:hover td:first-child,
	tbody tr:focus-within td:first-child {
		border-top-left-radius: var(--musify-radius-small);
		border-bottom-left-radius: var(--musify-radius-small);
	}
	tbody tr:hover td:last-child,
	tbody tr:focus-within td:last-child {
		border-top-right-radius: var(--musify-radius-small);
		border-bottom-right-radius: var(--musify-radius-small);
	}
	.title,
	.album,
	.added {
		text-align: left;
	}
	.album,
	.added,
	tbody td:nth-child(5) {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.title {
		padding-inline: var(--musify-song-table-title-padding-inline);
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
	.remove {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: var(--musify-song-table-remove-button-size);
		height: var(--musify-song-table-remove-button-size);
		padding: 0;
		border-radius: var(--musify-radius-fully-rounded);
		cursor: pointer;
	}
	.remove:not(:disabled):hover {
		background: var(--musify-color-bg-on-raised);
	}
	button:disabled {
		cursor: default;
	}
	button[aria-disabled='true'] {
		cursor: default;
	}
	button:focus-visible {
		outline: var(--musify-focus-ring-width) solid var(--musify-color-accent-primary);
		outline-offset: var(--musify-focus-ring-offset);
	}
	.remove :global(.remove-icon) {
		width: var(--musify-song-table-remove-icon-size);
		height: var(--musify-song-table-remove-icon-size);
	}
	.collection-table[data-presentation='playlist'] .table-scroll,
	.collection-table[data-presentation='mix'] .table-scroll {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-height: 0;
	}
	.collection-table[data-presentation='playlist'] table,
	.collection-table[data-presentation='mix'] table {
		border-collapse: separate;
		border-spacing: 0;
	}
	.collection-table[data-presentation='playlist'] .number-column,
	.collection-table[data-presentation='mix'] .number-column {
		width: 3.99%;
	}
	.collection-table[data-presentation='playlist'] .title-column,
	.collection-table[data-presentation='mix'] .title-column {
		width: 35.91%;
	}
	.collection-table[data-presentation='playlist'] .album-column,
	.collection-table[data-presentation='mix'] .album-column {
		width: 37.9%;
	}
	.collection-table[data-presentation='playlist'] .added-column,
	.collection-table[data-presentation='mix'] .added-column,
	.collection-table[data-presentation='playlist'] .added,
	.collection-table[data-presentation='mix'] .added {
		display: none;
	}
	.collection-table[data-presentation='playlist'] .duration-column,
	.collection-table[data-presentation='mix'] .duration-column {
		width: 11.47%;
	}
	.collection-table[data-presentation='playlist'] .actions-column,
	.collection-table[data-presentation='mix'] .actions-column {
		width: 10.73%;
	}
	.collection-table[data-presentation='playlist'] thead th,
	.collection-table[data-presentation='mix'] thead th {
		font-weight: var(--musify-font-weight-medium);
	}
	.collection-table[data-presentation='playlist'] thead th:first-child,
	.collection-table[data-presentation='playlist'] thead th:last-child,
	.collection-table[data-presentation='mix'] thead th:first-child,
	.collection-table[data-presentation='mix'] thead th:last-child {
		font-size: 0;
	}
	.collection-table[data-presentation='playlist'] tbody td,
	.collection-table[data-presentation='mix'] tbody td {
		border-bottom: 0;
	}
	.collection-table[data-presentation='playlist'] tbody td:first-child,
	.collection-table[data-presentation='mix'] tbody td:first-child {
		padding-left: var(--musify-spacing-medium);
	}
	.collection-table[data-presentation='playlist'] tbody tr:hover,
	.collection-table[data-presentation='playlist'] tbody tr:focus-within,
	.collection-table[data-presentation='mix'] tbody tr:hover,
	.collection-table[data-presentation='mix'] tbody tr:focus-within {
		background: transparent;
	}
	.collection-table[data-presentation='playlist'] tbody tr:hover td,
	.collection-table[data-presentation='playlist'] tbody tr:focus-within td,
	.collection-table[data-presentation='mix'] tbody tr:hover td,
	.collection-table[data-presentation='mix'] tbody tr:focus-within td {
		background: var(--musify-color-bg-hover);
	}
	.collection-table[data-presentation='playlist'] tbody tr:hover td:first-child,
	.collection-table[data-presentation='playlist'] tbody tr:focus-within td:first-child,
	.collection-table[data-presentation='mix'] tbody tr:hover td:first-child,
	.collection-table[data-presentation='mix'] tbody tr:focus-within td:first-child {
		border-top-left-radius: var(--musify-radius-medium);
		border-bottom-left-radius: var(--musify-radius-medium);
	}
	.collection-table[data-presentation='playlist'] tbody tr:hover td:last-child,
	.collection-table[data-presentation='playlist'] tbody tr:focus-within td:last-child,
	.collection-table[data-presentation='mix'] tbody tr:hover td:last-child,
	.collection-table[data-presentation='mix'] tbody tr:focus-within td:last-child {
		border-top-right-radius: var(--musify-radius-medium);
		border-bottom-right-radius: var(--musify-radius-medium);
	}
	.collection-table[data-presentation='playlist'] .remove {
		opacity: 0;
	}
	.collection-table[data-presentation='playlist'] tbody tr:hover .remove,
	.collection-table[data-presentation='playlist'] tbody tr:focus-within .remove {
		opacity: 1;
	}
	.collection-table[data-presentation='favorites'] .number-column {
		width: 4%;
	}
	.collection-table[data-presentation='favorites'] .title-column {
		width: 36%;
	}
	.collection-table[data-presentation='favorites'] .album-column {
		width: 38%;
	}
	.collection-table[data-presentation='favorites'] .added-column,
	.collection-table[data-presentation='favorites'] .added {
		display: none;
	}
	.collection-table[data-presentation='favorites'] .duration-column {
		width: 11.5%;
	}
	.collection-table[data-presentation='favorites'] .actions-column {
		width: 10.5%;
	}
	.collection-table[data-presentation='favorites'] thead th {
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-heading-small);
	}
	.collection-table[data-presentation='favorites'] tbody td {
		border-bottom: 0;
	}
	.collection-table[data-presentation='favorites'] tbody td:first-child {
		padding-left: var(--musify-spacing-medium);
	}
	.collection-table[data-presentation='favorites'] tbody tr.active td {
		background: var(--musify-color-bg-raised);
	}
	.collection-table[data-presentation='favorites'] tbody tr.active td:first-child {
		border-top-left-radius: var(--musify-radius-medium);
		border-bottom-left-radius: var(--musify-radius-medium);
	}
	.collection-table[data-presentation='favorites'] tbody tr.active td:last-child {
		border-top-right-radius: var(--musify-radius-medium);
		border-bottom-right-radius: var(--musify-radius-medium);
	}
	.collection-table[data-presentation='favorites'] tbody tr:hover,
	.collection-table[data-presentation='favorites'] tbody tr:focus-within {
		background: transparent;
	}
	.collection-table[data-presentation='favorites'] tbody tr:hover td,
	.collection-table[data-presentation='favorites'] tbody tr:focus-within td {
		background: var(--musify-color-bg-hover);
	}
	.collection-table[data-presentation='favorites'] tbody tr:hover td:first-child,
	.collection-table[data-presentation='favorites'] tbody tr:focus-within td:first-child {
		border-top-left-radius: var(--musify-radius-small);
	}
	.collection-table[data-presentation='favorites'] tbody tr:hover td:last-child,
	.collection-table[data-presentation='favorites'] tbody tr:focus-within td:last-child {
		border-top-right-radius: var(--musify-radius-small);
	}
	.collection-table[data-presentation='favorites'] thead th:first-child,
	.collection-table[data-presentation='favorites'] thead th:last-child {
		font-size: 0;
	}
	.collection-table[data-presentation='favorites'] .remove {
		opacity: 0;
	}
	.collection-table[data-presentation='favorites'] tbody tr:hover .remove,
	.collection-table[data-presentation='favorites'] tbody tr:focus-within .remove {
		opacity: 1;
	}

	@container application (min-width: 1025px) {
		.collection-table[data-presentation] {
			display: flex;
			flex: 1;
			flex-direction: column;
			overflow: visible;
			border-radius: 0;
			background: transparent;
		}
		.collection-table[data-presentation] .table-scroll {
			display: flex;
			flex: 1;
			flex-direction: column;
			min-height: 0;
		}
		.collection-table[data-presentation] table {
			border-spacing: 0 var(--musify-spacing-small);
		}
		.collection-table[data-presentation] tbody td {
			background: var(--musify-color-bg-raised);
		}
		.collection-table[data-presentation] tbody tr.active td {
			background: var(--musify-color-bg-hover);
		}
		.collection-table[data-presentation] tbody tr:hover td,
		.collection-table[data-presentation] tbody tr:focus-within td {
			background: var(--musify-color-bg-hover);
		}
		.collection-table[data-presentation] tbody td:first-child {
			border-radius: var(--musify-radius-medium) 0 0 var(--musify-radius-medium);
		}
		.collection-table[data-presentation] tbody td:last-child {
			border-radius: 0 var(--musify-radius-medium) var(--musify-radius-medium) 0;
		}
	}
</style>
