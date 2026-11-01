<script lang="ts">
	import { goto, invalidate } from '$app/navigation';
	import { page } from '$app/state';
	import searchIcon from '@iconify-icons/ant-design/search-outlined';

	import Button from '#lib/components/ui/Button.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import SearchField from '#lib/components/ui/SearchField.svelte';
	import SelectField from '#lib/components/ui/SelectField.svelte';
	import ManagedSongTable from '#lib/components/music/ManagedSongTable.svelte';
	import { genreDisplayName } from '#lib/data/genre-display';
	import type { ManagedTrack } from '#lib/types/music';
	import type { PageProps } from '#route-types/(app)/music';

	let { data }: PageProps = $props();
	let query = $state('');
	let genre = $state('');
	let status = $state<ManagedTrack['audioStatus'] | ''>('');
	let sort = $state('recent');
	let removingTrackId = $state<string | null>(null);
	let selectedTrackId = $state<string | null>(null);
	const genres = $derived([...new Set(data.music.tracks.flatMap((track) => track.genres))].sort());
	const filteredTracks = $derived(
		data.music.tracks
			.filter(
				(track) =>
					(!status || track.audioStatus === status) &&
					(!genre || track.genres.includes(genre)) &&
					`${track.title} ${track.artist}`.toLowerCase().includes(query.trim().toLowerCase())
			)
			.toSorted((first, second) => (sort === 'title' ? first.title.localeCompare(second.title) : 0))
	);

	function openUpload() {
		void goto(page.url.searchParams.get('theme') === 'light' ? '/upload?theme=light' : '/upload');
	}

	async function removeTrack(track: ManagedTrack) {
		if (data.isIllustrative || removingTrackId) {
			return;
		}
		if (!window.confirm(`Delete "${track.title}"? This cannot be undone.`)) {
			return;
		}

		removingTrackId = track.id;
		try {
			const response = await fetch(`/api/tracks/${encodeURIComponent(track.id)}`, {
				method: 'DELETE'
			});
			if (!response.ok) {
				window.alert('This song could not be deleted. Please try again.');
				return;
			}
			if (selectedTrackId === track.id) {
				selectedTrackId = null;
			}
			await invalidate('app:music');
		} catch {
			window.alert('This song could not be deleted. Please try again.');
		} finally {
			removingTrackId = null;
		}
	}
</script>

<svelte:head><title>Music - Musify</title></svelte:head>

<div class="music">
	<header class="music-header">
		<div>
			<h1>Music</h1>
			<p>Manage, edit and review the status of your songs in one place.</p>
		</div>
		{#if data.music.tracks.length}<div class="upload-action">
				<Button label="Upload songs" size="medium" onclick={openUpload} />
			</div>{/if}
	</header>
	<section class="library" aria-label="Your uploaded songs">
		{#if data.music.tracks.length}
			<div class="filters">
				<SearchField
					label="Search your songs"
					placeholder="Search your songs…"
					icon={searchIcon}
					variant="table"
					bind:value={query}
				/>
				<SelectField label="Filter by genre" tone="secondary" bind:value={genre}
					><option value="">All genres</option>{#each genres as item (item)}<option value={item}
							>{genreDisplayName(item)}</option
						>{/each}</SelectField
				>
				<SelectField label="Filter by processing status" tone="secondary" bind:value={status}
					><option value="">All statuses</option><option value="Completed">Processed</option><option
						value="Pending">Queued</option
					><option value="Processing">Processing</option><option value="Failed">Errors</option
					></SelectField
				>
				<SelectField label="Sort your songs" tone="secondary" bind:value={sort}
					><option value="recent">Most recent</option><option value="title">Title A-Z</option
					></SelectField
				>
			</div>
			<ManagedSongTable
				tracks={filteredTracks}
				playbackUnavailable={data.isIllustrative}
				editLayout={selectedTrackId !== null}
				{selectedTrackId}
				{removingTrackId}
				onEdit={(track) => (selectedTrackId = track.id)}
				onCloseEdit={() => (selectedTrackId = null)}
				onRemove={removeTrack}
			/>
		{:else}
			<div class="empty-area">
				<EmptyState
					title="No songs yet"
					description="Upload songs to start building your music library."
					icon={searchIcon}
					actionLabel="Upload songs"
					actionHref={page.url.searchParams.get('theme') === 'light'
						? '/upload?theme=light'
						: '/upload'}
					centered
					badgeTone="raised"
				/>
			</div>
		{/if}
	</section>
</div>

<style>
	.music {
		box-sizing: border-box;
		height: 100%;
		min-height: 0;
		overflow-y: auto;
		padding: 17px 38px 24px;
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-medium);
	}
	:global([data-theme='dark']) .music :global(img) {
		filter: brightness(0.9);
	}
	.music-header {
		display: flex;
		flex-shrink: 0;
		align-items: center;
		justify-content: space-between;
		gap: 24px;
		min-height: 80px;
	}
	h1,
	p {
		margin: 0;
	}
	h1 {
		font-size: var(--musify-font-size-page-title);
		line-height: var(--musify-line-height-page-title);
		font-weight: 600;
	}
	p {
		margin-top: 8px;
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
	}
	.upload-action :global(button) {
		border-radius: var(--musify-radius-small);
	}
	.library {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-height: 0;
		min-width: 0;
		overflow: hidden;
		background: var(--musify-color-bg-surface);
		border-radius: var(--musify-radius-large);
	}
	.filters {
		display: grid;
		grid-template-columns: minmax(240px, 680fr) repeat(2, minmax(140px, 280fr)) minmax(
				140px,
				284fr
			);
		align-items: center;
		min-height: 72px;
		gap: var(--musify-spacing-medium);
		padding: 0 16px;
	}
	.filters :global(select) {
		font-size: var(--musify-font-size-label);
		line-height: var(--musify-line-height-heading-small);
	}
	.empty-area {
		display: grid;
		min-height: 480px;
		place-items: center;
	}
</style>
