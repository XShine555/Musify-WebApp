<script lang="ts">
	import { getContext, onDestroy } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import Icon from '@iconify/svelte';
	import addIcon from '@iconify-icons/material-symbols/add';
	import searchIcon from '@iconify-icons/material-symbols/search';

	import { createPlaceholderPage, isPlaceholder, PLACEHOLDER_TRACKS } from '#lib/data/placeholders';
	import { deleteOwnItem } from '#lib/collections/delete';
	import { DeletionFlow } from '#lib/collections/deletion-flow.svelte.ts';
	import { MUTATION_CONTEXT, type MutationCoordinator } from '#lib/collections/mutations.svelte.ts';
	import DeletionConfirmation from '#lib/components/collections/DeletionConfirmation.svelte';
	import { refreshData, Streamed } from '#lib/utils/streamed.svelte.ts';
	import LoadingStatus from '#lib/components/ui/LoadingStatus.svelte';
	import LoadError from '#lib/components/ui/LoadError.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import Dropdown from '#lib/components/ui/Dropdown.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import SearchField from '#lib/components/ui/SearchField.svelte';
	import InfiniteScrollTrigger from '#lib/components/ui/InfiniteScrollTrigger.svelte';
	import { fetchItemPage, InfinitePages } from '#lib/utils/infinite-pages.svelte.ts';
	import SongEditDialog from '#lib/components/music/SongEditDialog.svelte';
	import ManagedSongTable from '#lib/components/music/ManagedSongTable.svelte';
	import { coverSrcAtSize } from '#lib/data/artwork';
	import { genreDisplayName } from '#lib/data/genre-display';
	import { isManagedTrack, isManagedTrackPlayable } from '#lib/data/music';
	import { formatTrackDuration } from '#lib/data/tracks';
	import { PLAYBACK_CONTEXT, type PlaybackSession } from '#lib/player/session.svelte.ts';
	import type { ManagedTrack } from '#lib/types/music';
	import type { PageProps } from '#route-types/(app)/music';
	import { resolveHref } from '#lib/utils/resolve-href';
	import { searchOptions } from '#lib/utils/search-options';
	import { createReachedTopScrollHandler } from '#lib/utils/scroll-reached-top';
	import { showSearchParams } from '#lib/utils/search-params';
	import { UrlSearchText } from '#lib/utils/url-search-text.svelte.ts';

	let { data }: PageProps = $props();
	const playback = getContext<PlaybackSession>(PLAYBACK_CONTEXT);
	const search = new UrlSearchText({
		readSearch: () => data.filters.search,
		submit: (text) => showFilteredPage({ q: text })
	});

	const music = new Streamed(() => data.music);
	// Filtering keeps the offered genres on screen.
	const genres = new Streamed(
		() => data.genres,
		() => page.url.pathname
	);
	const availableGenres = $derived(genres.value ?? []);

	const list = new InfinitePages({
		readFirstPage: () =>
			music.value ?? createPlaceholderPage(music.errorMessage ? [] : PLACEHOLDER_TRACKS),
		fetchPage: (pageNumber, signal) =>
			fetchItemPage({
				url: page.url,
				endpoint: '/api/music',
				pageNumber,
				signal,
				isItem: isManagedTrack
			}),
		readKey: (track) => track.id
	});

	const genre = $derived(data.filters.genre ?? '');
	const status = $derived(data.filters.audioStatus ?? '');
	let isTableAtTop = $state(false);
	let editedTrack = $state<ManagedTrack | null>(null);

	const lifetime = new AbortController();
	const deletion = new DeletionFlow({
		deleteItem: (id) =>
			deleteOwnItem({ request: fetch, kind: 'song', id, signal: lifetime.signal }),
		coordinator: getContext<MutationCoordinator>(MUTATION_CONTEXT),
		signal: lifetime.signal,
		onDeleted: () => refreshData('app:music')
	});

	onDestroy(() => lifetime.abort());

	const hasActiveFilters = $derived(
		Boolean(data.filters.search || data.filters.genre || data.filters.audioStatus)
	);
	const hasTracks = $derived(!music.value || list.totalItemCount > 0 || hasActiveFilters);
	let genreSearch = $state('');
	const genreOptions = $derived([
		{ value: '', label: 'All genres' },
		...searchOptions(
			availableGenres.map((option) => ({
				value: option.genre,
				label: genreDisplayName(option.genre)
			})),
			{ text: genreSearch, emptyMessage: 'No genres match this search' }
		)
	]);
	const statusOptions = [
		{ value: '', label: 'All statuses' },
		{ value: 'Completed', label: 'Processed' },
		{ value: 'Pending', label: 'Queued' },
		{ value: 'Processing', label: 'Processing' },
		{ value: 'Failed', label: 'Errors' }
	];

	function showFilteredPage(changes: Record<string, string>) {
		showPage(changes, { replace: true });
	}

	function showPage(changes: Record<string, string>, options = { replace: false }) {
		void showSearchParams(page.url, changes, options);
	}

	const musicScroll = createReachedTopScrollHandler({
		contentSelector: '.library',
		onChange: (hasReachedTop) => {
			isTableAtTop = hasReachedTop;
		}
	});

	$effect(() => () => musicScroll.cancel());

	function openUpload() {
		void goto(resolveHref('/upload'));
	}

	function playTrack(track: ManagedTrack) {
		if (isManagedTrackPlayable(track)) {
			void playback.controller?.playQueue([track]);
		}
	}

	function isOwnTrack(track: ManagedTrack) {
		return track.ownerUserId === data.user?.sub;
	}

	function openDeletion(track: ManagedTrack) {
		editedTrack = null;
		deletion.open({ id: track.id, name: track.title });
	}

	function handleMobileTrackKeydown(event: KeyboardEvent, track: ManagedTrack) {
		if (event.key !== 'Enter' && event.key !== ' ') {
			return;
		}

		event.preventDefault();
		editedTrack = track;
	}
</script>

<svelte:head><title>Music - Musify</title></svelte:head>

<div data-page-content class="music" class:has-tracks={hasTracks}>
	<div class="music-scroll" class:table-at-top={isTableAtTop} onscroll={musicScroll.handleScroll}>
		<PageHeader
			title={hasTracks ? 'Uploaded songs' : 'Music'}
			description={hasTracks
				? 'Manage, edit, and track your songs in one place.'
				: 'Manage your songs, complete their details and get them ready to play.'}
			compactDescription={hasTracks
				? 'Manage, edit, and track your songs in one place.'
				: 'Manage your songs and their details.'}
		>
			{#snippet actions()}
				{#if hasTracks}
					<Button label="Upload songs" size="medium" onclick={openUpload} />
				{/if}
			{/snippet}
		</PageHeader>

		<section class="library" aria-label="Your uploaded songs">
			{#if hasTracks}
				<div class="filters">
					<div class="song-search">
						<SearchField
							label="Search your songs"
							placeholder="Search your songs"
							icon={searchIcon}
							variant="music"
							bind:value={search.text}
						/>
					</div>
					<div class="filter">
						<Dropdown
							label="Filter by genre"
							variant="music"
							options={genreOptions}
							displayLabel={genre ? genreDisplayName(genre) : 'All genres'}
							search={{ label: 'Search genres', placeholder: 'Search genres' }}
							bind:searchText={genreSearch}
							bind:value={() => genre, (value) => showFilteredPage({ genre: value })}
						/>
					</div>
					<div class="filter">
						<Dropdown
							label="Filter by processing status"
							variant="music"
							options={statusOptions}
							bind:value={() => status, (value) => showFilteredPage({ status: value })}
						/>
					</div>
				</div>
			{/if}
			{#if music.isPending}
				<LoadingStatus label="Loading your songs" />
			{/if}
			{#if music.errorMessage}
				<LoadError message={music.errorMessage} />
			{:else if hasTracks}
				<div class="desktop-table">
					<ManagedSongTable
						tracks={list.isLoading
							? [...list.items, ...PLACEHOLDER_TRACKS.slice(0, 2)]
							: list.items}
						onPlay={playTrack}
						onEdit={(track) => (editedTrack = track)}
						onDelete={openDeletion}
						canDelete={isOwnTrack}
					/>
				</div>
				<div class="mobile-songs">
					{#each list.isLoading ? [...list.items, ...PLACEHOLDER_TRACKS.slice(0, 2)] : list.items as track (track.id)}
						<div
							class="mobile-song-row"
							class:musify-skeleton={isPlaceholder(track.id)}
							inert={isPlaceholder(track.id)}
							role="button"
							tabindex="0"
							aria-label={`Edit ${track.title}`}
							onclick={() => (editedTrack = track)}
							onkeydown={(event) => handleMobileTrackKeydown(event, track)}
						>
							<span class="mobile-cover" data-bone="shape"
								><CoverImage src={coverSrcAtSize(track.coverSrc, 'small')} /></span
							>
							<span class="mobile-details">
								<span class="mobile-title" data-bone="text">{track.title}</span>
								<span class="mobile-artist" data-bone="text">{track.artist}</span>
							</span>
							<span class="mobile-duration" data-bone="text"
								>{formatTrackDuration(track.durationSeconds)}</span
							>
						</div>
					{/each}
				</div>
				<InfiniteScrollTrigger
					hasMore={list.hasMore}
					isLoading={list.isLoading}
					hasError={list.hasError}
					onLoadMore={() => void list.loadMore()}
					onRetry={() => void list.retry()}
				/>
			{:else}
				<div class="empty-area">
					<EmptyState
						title="No songs yet"
						description="Upload songs to start building your music library."
						icon={searchIcon}
						actionLabel="Upload songs"
						onAction={openUpload}
						centered
						badgeTone="raised"
					/>
				</div>
			{/if}
		</section>
		{#if hasTracks}
			<button class="mobile-upload" type="button" aria-label="Upload songs" onclick={openUpload}
				><Icon icon={addIcon} aria-hidden="true" /></button
			>
		{/if}
	</div>
</div>

<DeletionConfirmation flow={deletion} kind="song" />

{#if editedTrack}
	{@const track = editedTrack}
	<SongEditDialog
		{track}
		{availableGenres}
		ownerUserId={track.ownerUserId}
		canManageCoauthors={isOwnTrack(track)}
		onClose={() => (editedTrack = null)}
		onDelete={isOwnTrack(track) ? () => openDeletion(track) : undefined}
	/>
{/if}

<style>
	.music {
		--musify-music-page-padding-inline-desktop: var(--musify-page-gutter-desktop);
		--musify-music-page-padding-block-start-compact: var(--musify-spacing-medium);
		--musify-music-page-padding-inline-compact: var(--musify-page-gutter);
		--musify-music-page-padding-block-end-compact: var(--musify-spacing-large);
		--musify-music-filter-min-height: 44px;
		--musify-music-empty-library-min-height-desktop: 320px;
		--musify-music-compact-edit-button-size: 36px;
		--musify-music-compact-edit-icon-size: 18px;
		--musify-music-compact-cover-size: var(--musify-data-table-compact-cover-size);
		--musify-music-compact-upload-target-size: var(--musify-floating-action-size-compact);
		--musify-music-empty-library-min-height-compact: 504px;
		--musify-music-empty-state-height-compact: 288px;
		--musify-music-empty-action-height-compact: var(--musify-field-height-compact);
		--musify-scrollbar-top-inset: 0px;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-large);
		height: calc(100% - var(--musify-page-top-inset));
		min-height: 0;
		margin-top: var(--musify-page-top-inset);
		overflow-y: auto;
		padding: 0 var(--musify-music-page-padding-inline-desktop);
	}
	.music > * {
		flex-shrink: 0;
	}
	.filters {
		box-sizing: border-box;
		display: flex;
		flex-wrap: wrap;
		margin-block-end: var(--musify-spacing-medium);
		align-items: center;
		gap: var(--musify-spacing-small);
		min-height: var(--musify-music-filter-min-height);
	}
	.filter {
		--musify-music-filter-width: 200px;
		flex: 0 1 var(--musify-music-filter-width);
		min-width: 0;
	}
	.song-search {
		--musify-music-search-width: 350px;
		flex: 0 1 var(--musify-music-search-width);
		min-width: 0;
	}
	.library {
		--musify-control-background: var(--musify-color-bg-raised);
		box-sizing: border-box;
		min-width: 0;
		padding-bottom: 0;
		overflow: visible;
		border-radius: var(--musify-radius-large);
		background: var(--musify-color-bg-raised);
	}
	.music.has-tracks .library {
		background: transparent;
	}
	:global(main.has-player) .music .library {
		flex-grow: 1;
	}
	/* The empty surface fills the space left under the header instead of a fixed design height. */
	.music:not(.has-tracks) .library {
		display: flex;
		flex: 1 1 auto;
		min-height: var(--musify-music-empty-library-min-height-desktop);
		background: transparent;
	}
	/* Like /upload, the empty state fills the library and centres its content in it. */
	.empty-area {
		--musify-empty-state-height: 100%;
		--musify-empty-state-min-height: 0px;

		display: flex;
		flex: 1;
		min-height: 0;
	}
	.mobile-songs,
	.mobile-upload {
		display: none;
	}

	.music-scroll {
		display: contents;
	}

	@container application (min-width: 1025px) {
		:global([data-app-shell] .content-panel > [data-page-content].music.has-tracks) {
			overflow: hidden;
			padding-block-end: 0;
		}

		:global([data-app-shell] .content-panel > .music.has-tracks > .music-scroll) {
			display: flex;
			flex: 1 1 0;
			flex-direction: column;
			gap: var(--musify-spacing-medium);
			min-height: 0;
			overflow: auto;
			overscroll-behavior: contain;
			border-radius: 0 0 var(--musify-radius-large) var(--musify-radius-large);
		}

		:global([data-app-shell] .content-panel > .music.has-tracks > .music-scroll.table-at-top) {
			border-radius: var(--musify-radius-large);
		}

		.music-scroll > * {
			flex-shrink: 0;
		}

		.library {
			padding-block-end: var(--musify-data-table-end-padding);
		}
	}

	@container application (max-width: 1024px) {
		.music {
			gap: var(--musify-spacing-medium);
			padding: var(--musify-music-page-padding-block-start-compact)
				var(--musify-music-page-padding-inline-compact)
				var(--musify-music-page-padding-block-end-compact);
		}

		.music.has-tracks {
			padding-bottom: 0;
		}
		.filters,
		.desktop-table {
			display: none;
		}
		.library,
		.music:not(.has-tracks) .library {
			min-height: 0;
			flex-grow: 0;
			padding: 0;
			background: transparent;
		}
		.mobile-songs {
			display: flex;
			flex-direction: column;
			gap: var(--musify-data-table-row-gap);
		}
		.mobile-song-row {
			box-sizing: border-box;
			display: flex;
			align-items: center;
			gap: var(--musify-spacing-small);
			min-width: 0;
			min-height: var(--musify-data-table-compact-row-min-height);
			padding: var(--musify-data-table-compact-row-padding);
			border-radius: var(--musify-radius-medium);
			background: var(--musify-card-background, var(--musify-color-bg-surface));
		}
		.mobile-song-row {
			cursor: pointer;
		}
		.mobile-cover {
			flex: 0 0 var(--musify-music-compact-cover-size);
			width: var(--musify-music-compact-cover-size);
			height: var(--musify-music-compact-cover-size);
			overflow: hidden;
			border-radius: var(--musify-radius-small);
			background: var(--musify-color-bg-image-placeholder);
		}
		.mobile-details {
			display: flex;
			flex: 1;
			flex-direction: column;
			gap: var(--musify-spacing-minimal);
			min-width: 0;
		}
		.mobile-title,
		.mobile-artist {
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}
		.mobile-title {
			font-size: var(--musify-font-size-small);
			font-weight: var(--musify-font-weight-medium);
			line-height: var(--musify-line-height-large);
		}
		.mobile-artist,
		.mobile-duration {
			color: var(--musify-color-text-secondary);
			font-size: var(--musify-font-size-extra-small);
			line-height: var(--musify-line-height-heading-small);
		}
		.mobile-duration {
			flex: none;
			font-size: var(--musify-font-size-small);
		}
		.mobile-upload {
			position: sticky;
			bottom: var(--musify-spacing-medium);
			display: grid;
			place-items: center;
			align-self: flex-end;
			flex: 0 0 var(--musify-music-compact-upload-target-size);
			width: var(--musify-music-compact-upload-target-size);
			margin-top: auto;
			border: 0;
			border-radius: var(--musify-radius-large);
			background: var(--musify-color-accent-primary);
			color: var(--musify-color-text-on-accent);
			cursor: pointer;
		}
		.mobile-upload :global(svg) {
			width: var(--musify-icon-size-default);
			height: var(--musify-icon-size-default);
		}
		.empty-area {
			--musify-empty-state-height: var(--musify-music-empty-state-height-compact);
			--musify-empty-state-justify-content: center;
			--musify-empty-state-padding: var(--musify-spacing-large);
			--musify-empty-state-action-height: var(--musify-music-empty-action-height-compact);
			--musify-button-width: 100%;
			padding-top: 0;
			width: 100%;
		}

		.music:not(.has-tracks) {
			gap: var(--musify-spacing-large);
		}

		.music:not(.has-tracks) .library {
			display: grid;
			place-items: center;
			min-height: var(--musify-music-empty-library-min-height-compact);
			background: var(--musify-section-background, var(--musify-color-bg-surface));
		}
	}
</style>
