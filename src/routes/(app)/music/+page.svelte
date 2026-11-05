<script lang="ts">
	import Icon from '@iconify/svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import addIcon from '@iconify-icons/material-symbols/add';
	import searchIcon from '@iconify-icons/material-symbols/search';

	import Button from '#lib/components/ui/Button.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import SearchField from '#lib/components/ui/SearchField.svelte';
	import Dropdown from '#lib/components/ui/Dropdown.svelte';
	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import ManagedSongTable from '#lib/components/music/ManagedSongTable.svelte';
	import SongVisualEditor from '#lib/components/music/SongVisualEditor.svelte';
	import { genreDisplayName } from '#lib/data/genre-display';
	import type { ManagedTrack } from '#lib/types/music';
	import type { PageProps } from '#route-types/(app)/music';
	import { resolveTheme, themeHref } from '#lib/theme/navigation';

	let { data }: PageProps = $props();
	let query = $state('');
	let genre = $state('');
	let status = $state('');
	let selectedTrackId = $state<string | null>(null);
	let mobileEditedTrack = $state<ManagedTrack | null>(null);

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

	function openUpload() {
		void goto(themeHref('/upload', resolveTheme(page.url)));
	}
</script>

<svelte:head><title>Music - Musify</title></svelte:head>

<div class="music" class:has-tracks={hasTracks}>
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
				<p class="mobile-heading">Tap a song to edit it.</p>
			{:else}
				<h1 class="mobile-heading">Music</h1>
				<p class="mobile-heading">Manage your songs and their details.</p>
			{/if}
		</div>
		<div class="upload-action">
			<Button label="Upload songs" size="medium" onclick={openUpload} />
		</div>
	</header>

	{#if hasTracks}
		<div class="filters">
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
			<div class="song-search">
				<SearchField
					label="Search your songs"
					placeholder="Search your songs…"
					icon={searchIcon}
					variant="music"
					bind:value={query}
				/>
			</div>
		</div>
	{/if}

	<section class="library" aria-label="Your uploaded songs">
		{#if hasTracks}
			<div class="desktop-table">
				<ManagedSongTable
					tracks={filteredTracks}
					playbackUnavailable={data.isIllustrative}
					{selectedTrackId}
					onEdit={(track) => (selectedTrackId = track.id)}
					onCloseEdit={() => (selectedTrackId = null)}
				/>
			</div>
			<div class="mobile-songs">
				{#each data.music.tracks as track (track.id)}
					<button type="button" onclick={() => (mobileEditedTrack = track)}>
						<span class="mobile-cover"><CoverImage src={track.coverSrc} /></span>
						<span class="mobile-title">{track.title}</span>
					</button>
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
			><Icon icon={addIcon} width="24" height="24" /></button
		>
	{/if}
</div>

{#if mobileEditedTrack}
	<SongVisualEditor track={mobileEditedTrack} onClose={() => (mobileEditedTrack = null)} />
{/if}

<style>
	.music {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-large);
		height: 100%;
		min-height: 0;
		overflow-y: auto;
		padding: 17px 38px 0;
	}
	.music > * {
		flex-shrink: 0;
	}
	.music-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--musify-spacing-large);
		min-height: 60px;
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
		font-weight: 600;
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
		display: flex;
		justify-content: space-between;
		gap: var(--musify-spacing-medium);
		min-height: 44px;
	}
	.filter-selects {
		display: grid;
		grid-template-columns: repeat(2, 200px);
		gap: var(--musify-spacing-medium);
	}
	.song-search {
		flex: 0 1 480px;
		min-width: 200px;
	}
	.library {
		box-sizing: border-box;
		min-width: 0;
		padding-bottom: var(--musify-spacing-medium);
		border-radius: var(--musify-radius-large);
		background: var(--musify-color-bg-surface);
	}
	:global(main.has-player) .music .library {
		flex-grow: 1;
	}
	.music:not(.has-tracks) .library {
		min-height: 773px;
	}
	.empty-area {
		padding-top: 230.5px;
	}
	.mobile-heading,
	.mobile-songs,
	.mobile-upload {
		display: none;
	}

	@container application (max-width: 1024px) {
		.music {
			gap: var(--musify-spacing-medium);
			padding: var(--musify-spacing-medium) var(--musify-spacing-large) var(--musify-spacing-large);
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
			min-height: 60px;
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
		.mobile-songs button {
			box-sizing: border-box;
			display: flex;
			align-items: center;
			gap: var(--musify-spacing-small);
			width: 100%;
			min-width: 0;
			height: 48px;
			padding: var(--musify-spacing-extra-small);
			border: 0;
			border-radius: var(--musify-radius-medium);
			background: var(--musify-color-bg-surface);
			color: var(--musify-color-text-primary);
			font: inherit;
			font-size: var(--musify-font-size-small);
			line-height: var(--musify-line-height-large);
			text-align: left;
			cursor: pointer;
		}
		.mobile-cover {
			flex: 0 0 32px;
			width: 32px;
			height: 32px;
			overflow: hidden;
			border-radius: var(--musify-radius-small);
			background: var(--musify-color-bg-image-placeholder);
		}
		.mobile-title {
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}
		.mobile-upload {
			position: sticky;
			bottom: var(--musify-spacing-medium);
			display: grid;
			place-items: center;
			align-self: flex-end;
			flex: 0 0 56px;
			width: 56px;
			margin-top: auto;
			border: 0;
			border-radius: var(--musify-radius-large);
			background: var(--musify-color-accent-primary);
			color: var(--musify-color-text-on-accent);
			cursor: pointer;
		}
		.empty-area {
			padding-top: 0;
			width: 100%;
		}

		.music:not(.has-tracks) {
			gap: var(--musify-spacing-large);
		}

		.music:not(.has-tracks) .library {
			display: grid;
			place-items: center;
			min-height: 504px;
			background: var(--musify-color-bg-surface);
		}

		.empty-area :global(.empty-state) {
			height: 288px;
			justify-content: center;
			padding: var(--musify-spacing-large);
		}

		.empty-area :global(button) {
			width: 100%;
			height: 48px;
		}
	}
</style>
