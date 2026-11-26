<script lang="ts">
	import { getContext } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import Icon from '@iconify/svelte';
	import addIcon from '@iconify-icons/material-symbols/add';
	import searchIcon from '@iconify-icons/material-symbols/search';

	import Button from '#lib/components/ui/Button.svelte';
	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import Dropdown from '#lib/components/ui/Dropdown.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import SearchField from '#lib/components/ui/SearchField.svelte';
	import SongEditDialog from '#lib/components/music/SongEditDialog.svelte';
	import ManagedSongTable from '#lib/components/music/ManagedSongTable.svelte';

	import { coverSrcAtSize } from '#lib/data/artwork';
	import { genreDisplayName } from '#lib/data/genre-display';
	import { formatTrackDuration } from '#lib/data/tracks';
	import { PLAYBACK_CONTEXT, type PlaybackSession } from '#lib/player/session.svelte.ts';

	import type { ManagedTrack } from '#lib/types/music';
	import type { PageProps } from '#route-types/(app)/music';

	import { resolveTheme, themeHref } from '#lib/theme/navigation';
	import { resolveHref } from '#lib/utils/resolve-href.ts';

	let { data }: PageProps = $props();
	const playback = getContext<PlaybackSession>(PLAYBACK_CONTEXT);
	let query = $state('');
	let genre = $state('');
	let status = $state('');
	let isTableAtTop = $state(false);
	let editedTrack = $state<ManagedTrack | null>(null);

	const hasTracks = $derived(data.music.tracks.length > 0);
	const genres = $derived([...new Set(data.music.tracks.flatMap((track) => track.genres))].sort());
	const genreOptions = $derived([
		{ value: '', label: 'All genres' },
		...genres.map((genre) => ({ value: genre, label: genreDisplayName(genre) }))
	]);
	const statusOptions = [
		{ value: '', label: 'All statuses' },
		{ value: 'Completed', label: 'Processed' },
		{ value: 'Pending', label: 'Queued' },
		{ value: 'Processing', label: 'Processing' },
		{ value: 'Failed', label: 'Errors' }
	];
	const filteredTracks = $derived(
		data.music.tracks.filter(
			(track) =>
				(!status || track.audioStatus === status) &&
				(!genre || track.genres.includes(genre)) &&
				`${track.title} ${track.artist}`.toLowerCase().includes(query.trim().toLowerCase())
		)
	);

	function handleMusicScroll(event: Event) {
		const scrollArea = event.currentTarget;
		if (!(scrollArea instanceof HTMLElement)) {
			return;
		}

		const library = scrollArea.querySelector('.library');
		isTableAtTop =
			library !== null &&
			library.getBoundingClientRect().top <= scrollArea.getBoundingClientRect().top;
	}

	function openUpload() {
		void goto(resolveHref(themeHref('/upload', resolveTheme(page.url))));
	}

	function playTrack(track: ManagedTrack) {
		if (
			!data.isIllustrative &&
			track.audioStatus === 'Completed' &&
			track.playbackAvailable !== false
		) {
			void playback.controller?.playQueue([track]);
		}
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
	<div class="music-scroll" class:table-at-top={isTableAtTop} onscroll={handleMusicScroll}>
		<header class="music-header">
			<div>
				<h1 class="desktop-heading">{hasTracks ? 'Uploaded songs' : 'Music'}</h1>
				<p class="desktop-heading">
					{hasTracks
						? 'Manage, edit, and track your songs in one place.'
						: 'Manage your songs, complete their details and get them ready to play.'}
				</p>
				{#if hasTracks}
					<h1 class="mobile-heading">Uploaded songs</h1>
					<p class="mobile-heading">Manage, edit, and track your songs in one place.</p>
				{:else}
					<h1 class="mobile-heading">Music</h1>
					<p class="mobile-heading">Manage your songs and their details.</p>
				{/if}
			</div>
			<div class="upload-action">
				<Button label="Upload songs" size="medium" onclick={openUpload} />
			</div>
		</header>

		<section class="library" aria-label="Your uploaded songs">
			{#if hasTracks}
				<div class="filters">
					<div class="song-search">
						<SearchField
							label="Search your songs"
							placeholder="Search your songs…"
							icon={searchIcon}
							variant="music"
							bind:value={query}
						/>
					</div>
					<div class="filter-selects">
						<Dropdown
							label="Filter by genre"
							variant="music"
							options={genreOptions}
							bind:value={genre}
						/>
						<Dropdown
							label="Filter by processing status"
							variant="music"
							options={statusOptions}
							bind:value={status}
						/>
					</div>
				</div>
			{/if}
			{#if hasTracks}
				<div class="desktop-table">
					<ManagedSongTable
						tracks={filteredTracks}
						playbackUnavailable={data.isIllustrative}
						onPlay={playTrack}
						onEdit={(track) => (editedTrack = track)}
					/>
				</div>
				<div class="mobile-songs">
					{#each data.music.tracks as track (track.id)}
						<div
							class="mobile-song-row"
							role="button"
							tabindex="0"
							aria-label={`Edit ${track.title}`}
							onclick={() => (editedTrack = track)}
							onkeydown={(event) => handleMobileTrackKeydown(event, track)}
						>
							<span class="mobile-cover"
								><CoverImage src={coverSrcAtSize(track.coverSrc, 'small')} /></span
							>
							<span class="mobile-details">
								<span class="mobile-title">{track.title}</span>
								<span class="mobile-artist">{track.artist}</span>
							</span>
							<span class="mobile-duration">{formatTrackDuration(track.durationSeconds)}</span>
						</div>
					{/each}
				</div>
			{:else}
				<div class="empty-area">
					<EmptyState
						title="No songs yet"
						description="Upload songs to start building your music library."
						icon={searchIcon}
						actionLabel="Upload songs"
						onAction={openUpload}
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

{#if editedTrack}
	<SongEditDialog
		track={editedTrack}
		availableGenres={data.genres}
		ownerUserId={data.user?.sub ?? null}
		isIllustrative={data.isIllustrative}
		onClose={() => (editedTrack = null)}
	/>
{/if}

<style>
	.music {
		--musify-music-page-padding-inline-desktop: 38px;
		--musify-music-page-padding-block-start-compact: var(--musify-spacing-medium);
		--musify-music-page-padding-inline-compact: var(--musify-spacing-large);
		--musify-music-page-padding-block-end-compact: var(--musify-spacing-large);
		--musify-music-header-min-height: 60px;
		--musify-music-filter-min-height: 44px;
		--musify-music-filter-select-column-width: 200px;
		--musify-music-search-flex-basis: 350px;
		--musify-music-search-min-width: 200px;
		--musify-music-empty-library-min-height-desktop: 773px;
		--musify-music-empty-area-padding-block-start-desktop: 230.5px;
		--musify-music-compact-edit-button-size: 36px;
		--musify-music-compact-edit-icon-size: 18px;
		--musify-music-compact-cover-size: 48px;
		--musify-music-compact-row-height: 72px;
		--musify-music-compact-upload-target-size: 56px;
		--musify-music-empty-library-min-height-compact: 504px;
		--musify-music-empty-state-height-compact: 288px;
		--musify-music-empty-action-height-compact: 48px;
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
	.music-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--musify-spacing-large);
		min-height: var(--musify-music-header-min-height);
	}
	.music-header > div:first-child {
		min-width: 0;
	}
	h1,
	p {
		margin: 0;
	}
	h1 {
		font-size: var(--musify-font-size-heading-large);
		line-height: var(--musify-line-height-page-title);
		font-weight: var(--musify-font-weight-semi-bold);
		letter-spacing: var(--musify-letter-spacing-tight04);
	}
	p {
		margin-top: var(--musify-spacing-extra-small);
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
	}

	.music:not(.has-tracks) h1 {
		font-size: var(--musify-font-size-page-title);
		letter-spacing: var(--musify-letter-spacing-normal);
	}
	.filters {
		box-sizing: border-box;
		display: flex;
		/* Same rhythm as the administration pages: 16px under the heading and before the table. */
		padding-block: 0 var(--musify-spacing-medium);
		flex-wrap: wrap;
		align-items: center;
		gap: var(--musify-spacing-small);
		min-height: var(--musify-music-filter-min-height);
	}
	.filter-selects {
		--musify-dropdown-background: var(--musify-control-background, var(--musify-color-bg-dropdown));
		display: grid;
		grid-template-columns: repeat(2, var(--musify-music-filter-select-column-width));
		gap: var(--musify-spacing-small);
	}
	.song-search {
		flex: 0 1 var(--musify-music-search-flex-basis);
		min-width: var(--musify-music-search-min-width);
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
	.music:not(.has-tracks) .library {
		min-height: var(--musify-music-empty-library-min-height-desktop);
	}
	.empty-area {
		padding-top: var(--musify-music-empty-area-padding-block-start-desktop);
	}
	.mobile-heading,
	.mobile-songs,
	.mobile-upload {
		display: none;
	}

	.music-scroll {
		display: contents;
	}

	@container application (min-width: 1025px) {
		h1 {
			font-size: var(--musify-font-size-page-title);
			letter-spacing: var(--musify-letter-spacing-normal);
		}

		:global([data-app-shell] .content-panel > [data-page-content].music.has-tracks) {
			overflow: hidden;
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
			padding-bottom: 0;
		}

		/* The table keeps one row spacing after its last row, so this tops the bottom gap up to the page inset. */
		.music.has-tracks {
			padding-bottom: var(--musify-spacing-small);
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
		.desktop-heading,
		.upload-action,
		.filters,
		.desktop-table {
			display: none;
		}
		.mobile-heading {
			display: block;
		}
		.music-header {
			min-height: var(--musify-music-header-min-height);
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
			gap: var(--musify-spacing-extra-small);
		}
		.mobile-song-row {
			box-sizing: border-box;
			display: flex;
			align-items: center;
			gap: var(--musify-spacing-small);
			min-width: 0;
			height: var(--musify-music-compact-row-height);
			padding: var(--musify-spacing-small) var(--musify-spacing-medium) var(--musify-spacing-small)
				var(--musify-spacing-small);
			border-radius: var(--musify-radius-medium);
			background: var(--musify-color-bg-surface);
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
