<script lang="ts">
	import CloseIcon from '@iconify-svelte/material-symbols/close';
	import searchIcon from '@iconify-icons/ant-design/search-outlined';

	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import SearchField from '#lib/components/ui/SearchField.svelte';
	import SelectField from '#lib/components/ui/SelectField.svelte';
	import TablePagination from '#lib/components/music/TablePagination.svelte';
	import type { CatalogTrack } from '#lib/types/music';

	type Props = {
		tracks: readonly CatalogTrack[];
		removalPending: boolean;
		collectionKind?: 'favorites' | 'playlist' | 'mix';
		showRemove?: boolean;
		playlistId?: string;
		canRemoveFromPlaylist?: boolean;
		activeTrackId?: string | null;
		playbackUnavailable?: boolean;
		query?: string;
		onSelect: (index: number) => void;
		onRemove?: (trackId: string) => void;
	};
	let {
		tracks,
		removalPending,
		collectionKind = 'favorites',
		showRemove = true,
		playlistId,
		canRemoveFromPlaylist = false,
		activeTrackId = null,
		playbackUnavailable = false,
		query = $bindable(''),
		onSelect,
		onRemove = () => {}
	}: Props = $props();
	let sort = $state('recent');
	let pageNumber = $state(1);
	const orderedTracks = $derived.by(() => {
		const items = tracks.map((track, index) => ({ track, index }));
		if (sort === 'title') {
			items.sort((first, second) => first.track.title.localeCompare(second.track.title));
		}
		if (sort === 'duration') {
			items.sort((first, second) => first.track.durationSeconds - second.track.durationSeconds);
		}
		return items;
	});
	const currentPage = $derived(Math.min(pageNumber, Math.max(1, Math.ceil(tracks.length / 8))));
	const visibleTracks = $derived(orderedTracks.slice((currentPage - 1) * 8, currentPage * 8));

	function formatDuration(seconds: number) {
		return `${Math.floor(seconds / 60)}:${Math.floor(seconds % 60)
			.toString()
			.padStart(2, '0')}`;
	}
</script>

<div class="collection-table">
	<div class="mobile-list">
		<SearchField
			label={collectionKind === 'mix' ? 'Search songs in this mix' : 'Search collection songs'}
			placeholder={collectionKind === 'favorites'
				? 'Search liked songs...'
				: collectionKind === 'mix'
					? 'Search this mix...'
					: 'Search this playlist...'}
			icon={searchIcon}
			variant="table"
			bind:value={query}
		/>
		<div class="mobile-items">
			{#each tracks as track, index (track.id)}
				<button
					type="button"
					data-context-menu-kind="track"
					data-playlist-id={collectionKind === 'playlist' ? playlistId : undefined}
					data-playlist-removable={collectionKind === 'playlist' ? canRemoveFromPlaylist : undefined}
					data-track-id={track.id}
					data-track-title={track.title}
					data-track-artist={track.artist}
					data-track-duration={track.durationSeconds}
					data-track-cover={track.coverSrc ?? ''}
					data-playback-available={!playbackUnavailable}
					aria-disabled={playbackUnavailable}
					onclick={() => {
						if (!playbackUnavailable) onSelect(index);
					}}
				>
					<span class="mobile-cover"><CoverImage src={track.coverSrc} /></span>
					<span class="mobile-details"><span>{track.title}</span><small>{track.artist}</small></span
					>
				</button>
			{/each}
		</div>
	</div>
	<div class="desktop-table">
		<div class="filters">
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
			<SelectField
				label="Filter by genre"
				disabled
				title="Genre information is unavailable for this collection"
				><option value="">All genres</option></SelectField
			>
			<SelectField
				label="Filter by added date"
				disabled
				title="Added dates are not available from the API"
				><option value="">Date added</option></SelectField
			>
			<SelectField label="Sort songs" bind:value={sort} onchange={() => (pageNumber = 1)}
				><option value="recent">Most recent</option><option value="title">Title A-Z</option><option
					value="duration">Duration</option
				></SelectField
			>
		</div>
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
						<tr class:active={track.id === activeTrackId}>
							<td>{(currentPage - 1) * 8 + rowIndex + 1}</td>
							<td class="title">
								<button
									class="song"
									type="button"
									data-context-menu-kind="track"
									data-track-id={track.id}
									data-track-title={track.title}
									data-track-artist={track.artist}
									data-track-duration={track.durationSeconds}
									data-track-cover={track.coverSrc ?? ''}
									data-playback-available={!playbackUnavailable}
					data-playlist-id={collectionKind === 'playlist' ? playlistId : undefined}
					data-playlist-removable={collectionKind === 'playlist' ? canRemoveFromPlaylist : undefined}
									aria-disabled={playbackUnavailable}
									aria-label={`Play ${track.title} by ${track.artist}`}
									onclick={() => {
										if (!playbackUnavailable) onSelect(index);
									}}
								>
									<span class="cover"><CoverImage src={track.coverSrc} /></span>
									<span class="details">
										<span class="song-title">{track.title}</span>
										<span class="artist">{track.artist}</span>
									</span>
								</button>
							</td>
							<td class="album" aria-label="Album unavailable">-</td>
							<td class="added" aria-label="Added date unavailable"></td>
							<td>{formatDuration(track.durationSeconds)}</td>
							<td>
								{#if showRemove}
									<button
										class="remove"
										type="button"
										aria-label={`Remove ${track.title} from ${collectionKind}`}
										disabled={removalPending}
										onclick={() => onRemove(track.id)}
									>
										<CloseIcon width="16" height="16" />
									</button>
								{/if}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		{#if tracks.length > 8}<TablePagination total={tracks.length} bind:page={pageNumber} />{/if}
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
		.mobile-items {
			overflow: hidden;
			border-radius: var(--musify-radius-large);
			background: var(--musify-color-bg-surface);
		}
		.mobile-items button {
			box-sizing: border-box;
			display: flex;
			align-items: center;
			gap: var(--musify-spacing-medium);
			width: 100%;
			height: 80px;
			padding: var(--musify-spacing-small) var(--musify-spacing-medium);
			border: 0;
			background: transparent;
			color: var(--musify-color-text-primary);
			font: inherit;
			text-align: left;
		}
		.mobile-cover {
			flex: 0 0 48px;
			height: 48px;
			overflow: hidden;
			border-radius: var(--musify-radius-small);
			background: var(--musify-color-bg-image-placeholder);
		}
		.mobile-details {
			display: flex;
			flex-direction: column;
			min-width: 0;
			font-size: var(--musify-font-size-small);
			line-height: var(--musify-line-height-large);
		}
		.mobile-details span,
		.mobile-details small {
			overflow: hidden;
			white-space: nowrap;
			text-overflow: ellipsis;
		}
		.mobile-details small {
			color: var(--musify-color-text-secondary);
			font-size: var(--musify-font-size-extra-small);
			line-height: var(--musify-line-height-medium);
		}
	}
	.collection-table {
		overflow: hidden;
		border-radius: var(--musify-radius-large);
		background: var(--musify-color-bg-surface);
	}
	.filters {
		display: grid;
		grid-template-columns: minmax(240px, 680fr) repeat(2, minmax(140px, 280fr)) minmax(
				140px,
				284fr
			);
		align-items: center;
		gap: var(--musify-spacing-medium);
		min-height: 72px;
		padding: 0 16px;
	}
	.table-scroll {
		min-width: 0;
		margin-inline: var(--musify-spacing-medium);
		overflow-x: auto;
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
		height: 40px;
		background: transparent;
		font-size: var(--musify-font-size-label);
		font-weight: 400;
	}
	td {
		height: 72px;
		border-bottom: 1px solid var(--musify-color-border-subtle);
	}
	tbody tr:hover td,
	tbody tr:focus-within td {
		background: var(--musify-color-bg-elevated);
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
		padding-inline: 16px;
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
	.cover {
		width: 48px;
		height: 48px;
		flex: 0 0 48px;
		overflow: hidden;
		border-radius: var(--musify-radius-small);
		background: var(--musify-color-bg-image-placeholder);
	}
	.details {
		display: flex;
		flex-direction: column;
		flex: 1 1 0;
		gap: 2px;
		min-width: 0;
	}
	.song-title {
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-navigation);
		font-weight: 500;
		line-height: var(--musify-line-height-size21);
	}
	.artist {
		font-size: var(--musify-font-size-extra-small);
	}
	.song-title,
	.artist {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.remove {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 32px;
		height: 32px;
		padding: 0;
		cursor: pointer;
	}
	button:disabled {
		cursor: default;
	}
	button[aria-disabled='true'] {
		cursor: default;
	}
	button:focus-visible {
		outline: 2px solid var(--musify-color-accent-primary);
		outline-offset: 2px;
	}
</style>
