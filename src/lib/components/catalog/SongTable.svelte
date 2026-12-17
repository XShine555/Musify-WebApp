<script lang="ts">
	import { page } from '$app/state';
	import Icon from '@iconify/svelte';
	import closeIcon from '@iconify-icons/material-symbols/close';
	import searchIcon from '@iconify-icons/ant-design/search-outlined';

	import { isPlaceholder } from '#lib/data/placeholders';
	import TrackIdentity from '#lib/components/catalog/TrackIdentity.svelte';
	import TrackMenuButton from '#lib/components/catalog/TrackMenuButton.svelte';
	import SearchField from '#lib/components/ui/SearchField.svelte';
	import SelectField from '#lib/components/ui/SelectField.svelte';
	import InfiniteScrollTrigger from '#lib/components/ui/InfiniteScrollTrigger.svelte';
	import type { ArtworkSize } from '#lib/data/artwork';
	import { formatTrackDuration } from '#lib/data/tracks';
	import { resolveTheme, themeHref } from '#lib/theme/navigation';
	import type { CatalogTrack } from '#lib/types/music';
	import { resolveHref } from '#lib/utils/resolve-href';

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
		playbackAvailable?: boolean;
		playbackUnavailable?: boolean;
		onSelect: (index: number) => void;
		onRemove?: (trackId: string) => void;
	};

	const VISIBLE_BATCH_SIZE = 25;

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
		playbackAvailable = true,
		playbackUnavailable = false,
		onSelect,
		onRemove = () => {}
	}: Props = $props();
	let query = $state('');
	let sort = $state('recent');
	let visibleCount = $state(VISIBLE_BATCH_SIZE);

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
	// The whole collection is already loaded; rows are drawn in batches as the reader scrolls, in
	// both the mobile list and the desktop table, so a long collection never mounts every row at once.
	const visibleTracks = $derived(orderedTracks.slice(0, visibleCount));
</script>

<div class="collection-table">
	<div class="mobile-list">
		{#if showToolbar}
			<SearchField
				label={collectionKind === 'mix' ? 'Search songs in this mix' : 'Search collection songs'}
				placeholder={collectionKind === 'favorites'
					? 'Search liked songs'
					: collectionKind === 'mix'
						? 'Search this mix'
						: 'Search this playlist'}
				icon={searchIcon}
				variant="table"
				bind:value={query}
				oninput={() => (visibleCount = VISIBLE_BATCH_SIZE)}
			/>
		{/if}
		<div class="mobile-items">
			{#each visibleTracks as { track, index }, rowIndex (track.id)}
				<div class="mobile-row">
					<button
						class:active={track.id === activeTrackId}
						class:musify-skeleton={isPlaceholder(track.id)}
						inert={isPlaceholder(track.id)}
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
						data-playback-available={playbackAvailable && !playbackUnavailable}
						aria-disabled={playbackUnavailable}
						onclick={() => {
							if (!playbackUnavailable) {
								onSelect(index);
							}
						}}
					>
						<span class="mobile-number" data-bone="text">{rowIndex + 1}</span>
						<TrackIdentity {track} density="compact" {coverSize} />
						<span class="mobile-duration" data-bone="text"
							>{formatTrackDuration(track.durationSeconds)}</span
						>
					</button>
					{#if !isPlaceholder(track.id)}
						<span class="menu"><TrackMenuButton title={track.title} /></span>
					{/if}
				</div>
			{/each}
		</div>
	</div>
	<div class="desktop-table">
		{#if showToolbar}
			<div class="toolbar">
				<SearchField
					label={collectionKind === 'mix' ? 'Search songs in this mix' : 'Search collection songs'}
					placeholder={collectionKind === 'favorites'
						? 'Search your favorite songs'
						: collectionKind === 'mix'
							? 'Search songs in this mix'
							: 'Search songs in this playlist'}
					icon={searchIcon}
					variant="table"
					bind:value={query}
					oninput={() => (visibleCount = VISIBLE_BATCH_SIZE)}
				/>
				<SelectField
					label="Sort songs"
					bind:value={sort}
					onchange={() => (visibleCount = VISIBLE_BATCH_SIZE)}
					><option value="recent">Most recent</option><option value="title">Title A-Z</option
					><option value="duration">Duration</option></SelectField
				>
			</div>
		{/if}
		<div class="table-scroll">
			<table
				class="musify-data-table"
				aria-label={collectionKind === 'playlist'
					? 'Playlist songs'
					: collectionKind === 'mix'
						? 'Mix songs'
						: 'Favorite songs'}
			>
				<colgroup
					><col class="number-column" /><col /><col class="album-column" /><col
						class="added-column"
					/><col class="duration-column" /><col class="actions-column" /></colgroup
				>
				<thead
					><tr
						><th scope="col"><span class="musify-visually-hidden">#</span></th><th
							scope="col"
							class="title">Title</th
						><th scope="col" class="album">Album</th><th scope="col" class="added">Added</th><th
							scope="col">Duration</th
						><th scope="col"><span class="musify-visually-hidden">Actions</span></th></tr
					></thead
				>
				<tbody>
					{#each visibleTracks as { track, index }, rowIndex (track.id)}
						<tr
							class:active={track.id === activeTrackId}
							class:musify-skeleton={isPlaceholder(track.id)}
							inert={isPlaceholder(track.id)}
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
							data-playback-available={playbackAvailable && !playbackUnavailable}
						>
							<td><span data-bone="text">{rowIndex + 1}</span></td>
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
							<td class="album">
								<span data-bone="text">
									{#each track.albums ?? [] as album, albumIndex (album.id)}
										{albumIndex > 0 ? ', ' : ''}<a
											class="album-link"
											href={resolveHref(
												themeHref(`/albums/${encodeURIComponent(album.id)}`, resolveTheme(page.url))
											)}>{album.title}</a
										>
									{:else}
										-
									{/each}
								</span>
							</td>
							<td class="added" aria-label="Added date unavailable"></td>
							<td><span data-bone="text">{formatTrackDuration(track.durationSeconds)}</span></td>
							<td>
								<span class="row-actions">
									{#if !isPlaceholder(track.id)}
										<TrackMenuButton title={track.title} />
									{/if}
									{#if showRemove}
										<button
											class="remove"
											data-bone="shape"
											type="button"
											aria-label={`Remove ${track.title} from ${collectionKind}`}
											disabled={removalPending}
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
	</div>
	<!-- Both layouts draw the same batch, so one trigger outside them works at every width. -->
	<InfiniteScrollTrigger
		hasMore={visibleCount < orderedTracks.length}
		isLoading={false}
		hasError={false}
		onLoadMore={() => (visibleCount += VISIBLE_BATCH_SIZE)}
		onRetry={() => (visibleCount += VISIBLE_BATCH_SIZE)}
	/>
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
		.mobile-items {
			--musify-track-identity-cover-size: var(--musify-data-table-compact-cover-size);
			display: flex;
			flex-direction: column;
			gap: var(--musify-data-table-row-gap);
		}
		/* Off-screen rows skip layout and paint; the size keeps the scroll length stable. */
		.mobile-row {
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
		.mobile-items button {
			box-sizing: border-box;
			content-visibility: auto;
			contain-intrinsic-size: auto var(--musify-data-table-compact-row-min-height);
			display: flex;
			align-items: center;
			gap: var(--musify-spacing-small);
			width: 100%;
			min-width: 0;
			min-height: var(--musify-data-table-compact-row-min-height);
			padding: var(--musify-data-table-compact-row-padding);
			padding-inline-end: calc(
				var(--musify-spacing-small) + var(--musify-icon-button-size-inline) +
					var(--musify-spacing-extra-small)
			);
			border: 0;
			border-radius: var(--musify-radius-medium);
			background: var(--musify-color-bg-raised);
			color: var(--musify-color-text-primary);
			font: inherit;
			text-align: left;
			cursor: pointer;
		}
		.mobile-items button:hover,
		.mobile-items button.active {
			background: var(--musify-color-bg-hover);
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
		--musify-song-table-mobile-number-width: 28px;
		--musify-song-table-remove-button-size: var(--musify-icon-action-size);
		--musify-song-table-remove-icon-size: 16px;
		--musify-song-table-search-min-width: 240px;
		--musify-song-table-sort-min-width: 140px;

		box-sizing: border-box;
		width: 100%;
		min-width: 0;
	}
	.toolbar {
		display: grid;
		grid-template-columns:
			minmax(var(--musify-song-table-search-min-width), 1fr)
			minmax(var(--musify-song-table-sort-min-width), 284fr);
		align-items: center;
		gap: var(--musify-spacing-medium);
		margin-block-end: var(--musify-spacing-medium);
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
	.added-column,
	.added {
		display: none;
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
	button[aria-disabled='true'] {
		cursor: default;
	}
	.remove :global(.remove-icon) {
		width: var(--musify-song-table-remove-icon-size);
		height: var(--musify-song-table-remove-icon-size);
	}
	@container application (min-width: 1025px) {
		.collection-table {
			display: flex;
			flex: 1;
			flex-direction: column;
		}
	}
</style>
