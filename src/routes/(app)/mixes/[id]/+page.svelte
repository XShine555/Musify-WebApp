<script lang="ts">
	import { getContext } from 'svelte';
	import { page } from '$app/state';
	import searchIcon from '@iconify-icons/ant-design/search-outlined';
	import PlayIcon from '@iconify-svelte/material-symbols/play-arrow';

	import CollectionHeader from '#lib/components/music/CollectionHeader.svelte';
	import SongTable from '#lib/components/music/SongTable.svelte';
	import SearchField from '#lib/components/ui/SearchField.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import { PLAYBACK_CONTEXT, type PlaybackSession } from '#lib/player/session.svelte.ts';
	import type { PageProps } from '#route-types/(app)/mixes/[id]';

	let { data }: PageProps = $props();
	const playback = getContext<PlaybackSession>(PLAYBACK_CONTEXT);
	let query = $state('');

	const tracks = $derived(data.mix.tracks);
	const filteredTracks = $derived(
		tracks.filter((track) =>
			`${track.title} ${track.artist}`.toLowerCase().includes(query.trim().toLowerCase())
		)
	);
	const durationSeconds = $derived(
		tracks.reduce((total, track) => total + track.durationSeconds, 0)
	);
	const activeTrackId = $derived(
		playback.snapshot?.queue[playback.snapshot.currentIndex]?.id ??
			data.illustrativePlayback?.tracks[0]?.id ??
			null
	);

	function selectTrack(index: number) {
		playback.library?.cancelPlaylist();
		if (data.isIllustrative) {
			playback.controller?.prepareQueue(filteredTracks, index);
			return;
		}
		void playback.controller?.playQueue(filteredTracks, index);
	}
</script>

<svelte:head><title>{data.mix.title} - Musify</title></svelte:head>

<div class="mix-detail">
	<CollectionHeader
		title={data.mix.title}
		description={data.mix.subtitle}
		coverSrc={'coverSrc' in data.mix ? data.mix.coverSrc : undefined}
		categoryLabel="MIX"
		count={tracks.length}
		{durationSeconds}
		visibility="For you"
	/>
	<div class="mix-controls" class:empty-controls={!tracks.length}>
		{#if tracks.length}
			<button
				class="play-mix"
				type="button"
				aria-label={`Play ${data.mix.title}`}
				disabled={data.isIllustrative}
				onclick={() => selectTrack(0)}><PlayIcon width="24" height="24" /></button
			>
		{/if}
		{#if tracks.length}
			<div class="mix-search">
				<SearchField
					label={`Search songs in ${data.mix.title}`}
					placeholder="Search this mix…"
					icon={searchIcon}
					variant="table"
					bind:value={query}
				/>
			</div>
		{/if}
	</div>

	<section class="songs" class:empty={!tracks.length} aria-label={`${data.mix.title} songs`}>
		{#if tracks.length}
			<div class="song-list">
				<SongTable
					tracks={filteredTracks}
					bind:query
					collectionKind="mix"
					showRemove={false}
					{activeTrackId}
					playbackUnavailable={data.isIllustrative}
					removalPending
					onSelect={selectTrack}
				/>
			</div>
		{:else}
			<div class="empty-area">
				<EmptyState
					title="No songs in this mix"
					description="Songs for this mix will appear here."
					icon={searchIcon}
					actionLabel="Explore music"
					actionHref={page.url.searchParams.get('theme') === 'light'
						? '/explore?theme=light'
						: '/explore'}
					centered
					contentSized
					badgeTone="raised"
				/>
			</div>
		{/if}
	</section>
</div>

<style>
	.mix-detail {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		height: 100%;
		min-height: 0;
		overflow-y: auto;
		padding: 17px 38px 0;
	}
	.mix-controls {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex: 0 0 64px;
		min-width: 0;
		padding: 4px 0 12px;
		gap: var(--musify-spacing-medium);
	}
	.play-mix {
		box-sizing: border-box;
		display: grid;
		place-items: center;
		flex: 0 0 48px;
		width: 48px;
		height: 48px;
		padding: 0;
		border: 0;
		border-radius: var(--musify-radius-fully-rounded);
		background: var(--musify-color-accent-primary);
		color: var(--musify-color-text-on-accent);
	}
	.play-mix:disabled {
		cursor: not-allowed;
		opacity: 0.5;
	}
	.mix-search {
		flex: 0 0 420px;
		min-width: 0;
	}
	.mix-search :global(label[data-variant='table']) {
		height: 44px;
		gap: 12px;
		padding: 0 16px;
		background: var(--musify-color-bg-surface);
	}
	.mix-search :global(label[data-variant='table'] input) {
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
	}
	.songs {
		display: flex;
		flex: 1 1 auto;
		min-height: 0;
		min-width: 0;
	}
	.song-list {
		flex: 1;
		min-height: 0;
		min-width: 0;
	}
	.songs :global(.collection-table) {
		display: flex;
		flex-direction: column;
		height: 100%;
	}
	.songs :global(.desktop-table) {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-height: 0;
	}
	.songs :global(.table-scroll) {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-height: 0;
	}
	.songs :global(.filters),
	.songs :global(.mobile-list > label) {
		display: none;
	}
	.songs :global(.number-column) {
		width: 3.99%;
	}
	.songs :global(.title-column) {
		width: 35.91%;
	}
	.songs :global(.album-column) {
		width: 37.9%;
	}
	.songs :global(.added-column) {
		display: none;
	}
	.songs :global(.duration-column) {
		width: 11.47%;
	}
	.songs :global(.actions-column) {
		width: 10.73%;
	}
	.songs :global(table) {
		border-collapse: separate;
		border-spacing: 0;
	}
	.songs :global(thead th) {
		background: transparent;
		font-weight: 500;
		line-height: 18px;
	}
	.songs :global(tbody td) {
		border-bottom: 0;
	}
	.songs :global(tbody td:first-child) {
		padding-left: 16px;
	}
	.songs :global(tbody tr:hover),
	.songs :global(tbody tr:focus-within) {
		background: transparent;
	}
	.songs :global(tbody tr:hover td),
	.songs :global(tbody tr:focus-within td) {
		background: var(--musify-color-bg-hover);
	}
	.songs :global(tbody tr:hover td:first-child),
	.songs :global(tbody tr:focus-within td:first-child) {
		border-top-left-radius: var(--musify-radius-medium);
		border-bottom-left-radius: var(--musify-radius-medium);
	}
	.songs :global(tbody tr:hover td:last-child),
	.songs :global(tbody tr:focus-within td:last-child) {
		border-top-right-radius: var(--musify-radius-medium);
		border-bottom-right-radius: var(--musify-radius-medium);
	}
	.songs :global(.added),
	.songs :global(.desktop-table .filters) {
		display: none;
	}
	.songs :global(thead th:first-child),
	.songs :global(thead th:last-child) {
		font-size: 0;
	}
	.songs :global(.artist) {
		line-height: 18px;
	}
	.songs.empty {
		display: grid;
		flex: 1;
		min-height: 320px;
		border-radius: var(--musify-radius-large);
		background: var(--musify-color-bg-surface);
	}
	.empty-area {
		display: grid;
		width: 100%;
		height: 100%;
		place-items: center;
		padding: 40px;
	}
	@container application (max-width: 1024px) {
		.mix-detail {
			padding: var(--musify-spacing-medium) var(--musify-spacing-large) var(--musify-spacing-large);
		}
		.mix-controls {
			flex: 0 0 124px;
			flex-direction: column;
			align-items: stretch;
			justify-content: flex-start;
			gap: var(--musify-spacing-small);
		}
		.mix-controls.empty-controls {
			flex-basis: 64px;
			flex-direction: row;
			justify-content: flex-start;
		}
		.mix-search {
			flex: 0 0 48px;
			height: 48px;
		}
		.mix-search :global(label[data-variant='table']) {
			height: 48px;
			background: var(--musify-color-bg-surface);
		}
		.songs.empty {
			min-height: 400px;
		}
		.songs :global(.desktop-table) {
			display: none;
		}
		.songs :global(.collection-table) {
			display: flex;
			height: 100%;
			min-height: 0;
		}
		.songs :global(.mobile-list) {
			display: flex;
			flex: 1;
			min-height: 0;
			gap: 0;
		}
		.songs :global(.mobile-items) {
			flex: 1;
			min-height: 0;
			overflow-y: auto;
			padding-bottom: var(--musify-spacing-medium);
		}
		.songs :global(.mobile-items button) {
			height: 72px;
		}
	}
</style>
