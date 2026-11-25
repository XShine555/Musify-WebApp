<script lang="ts">
	import Icon from '@iconify/svelte';
	import { getContext } from 'svelte';
	import { page } from '$app/state';
	import searchIcon from '@iconify-icons/ant-design/search-outlined';
	import playArrowIcon from '@iconify-icons/material-symbols/play-arrow';

	import CollectionHeader from '#lib/components/collections/CollectionHeader.svelte';
	import SongTable from '#lib/components/catalog/SongTable.svelte';
	import SearchField from '#lib/components/ui/SearchField.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import { PLAYBACK_CONTEXT, type PlaybackSession } from '#lib/player/session.svelte.ts';
	import { resolveTheme, themeHref } from '#lib/theme/navigation';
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

<div data-page-content class="mix-detail">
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
				onclick={() => selectTrack(0)}><Icon icon={playArrowIcon} /></button
			>
		{/if}
		{#if tracks.length}
			<div class="mix-search">
				<SearchField
					label={`Search songs in ${data.mix.title}`}
					placeholder="Search this mix…"
					icon={searchIcon}
					variant="table"
					style="--musify-search-field-height: var(--musify-mix-search-height); --musify-search-field-gap: var(--musify-spacing-small); --musify-search-field-padding-block: var(--musify-spacing-none); --musify-search-field-background: var(--musify-control-background, var(--musify-color-bg-surface));"
					inputStyle="--musify-search-field-font-size: var(--musify-font-size-small); --musify-search-field-line-height: var(--musify-line-height-large);"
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
					coverSize="small"
					collectionKind="mix"
					showToolbar={false}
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
					actionHref={themeHref('/explore', resolveTheme(page.url))}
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
		--musify-mix-controls-height-default: 64px;
		--musify-mix-controls-height-desktop: 56px;
		--musify-mix-controls-height-mobile: 124px;
		--musify-mix-controls-height-mobile-empty: 64px;
		--musify-mix-controls-desktop-padding-bottom: 6px;
		--musify-mix-search-width-desktop: 420px;
		--musify-mix-search-height: var(--musify-search-field-height-compact);
		--musify-mix-search-height-mobile: 48px;
		--musify-mix-empty-min-height-desktop: 320px;
		--musify-mix-empty-min-height-mobile: 400px;
		--musify-scrollbar-top-inset: 0px;
		margin-top: var(--musify-page-top-inset);
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		height: calc(100% - var(--musify-page-top-inset));
		min-height: 0;
		overflow-y: auto;
		padding: 0 var(--musify-page-gutter) 0;
	}
	.mix-controls {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex: 0 0 var(--musify-mix-controls-height-default);
		min-width: 0;
		padding-block: var(--musify-spacing-extra-extra-small) var(--musify-spacing-small);
		padding-inline: 0;
		gap: var(--musify-spacing-medium);
	}
	.play-mix {
		box-sizing: border-box;
		display: grid;
		place-items: center;
		flex: 0 0 var(--musify-icon-button-size-collection-play);
		width: var(--musify-icon-button-size-collection-play);
		height: var(--musify-icon-button-size-collection-play);
		padding: 0;
		border: 0;
		border-radius: var(--musify-radius-fully-rounded);
		background: var(--musify-color-accent-primary);
		color: var(--musify-color-text-on-accent);
	}
	.play-mix :global(svg) {
		width: var(--musify-icon-size-default);
		height: var(--musify-icon-size-default);
	}
	.play-mix:disabled {
		cursor: not-allowed;
		opacity: 0.5;
	}
	.mix-search {
		flex: 0 0 var(--musify-mix-search-width-desktop);
		min-width: 0;
	}
	.songs {
		display: flex;
		flex: 1 0 auto;
		min-height: 0;
		min-width: 0;
	}
	.song-list {
		flex: 1;
		min-height: 0;
		min-width: 0;
	}
	.songs.empty {
		display: grid;
		flex: 1;
		min-height: var(--musify-mix-empty-min-height-desktop);
		border-radius: var(--musify-radius-large);
		background: var(--musify-section-background, var(--musify-color-bg-surface));
	}
	.empty-area {
		display: grid;
		width: 100%;
		height: 100%;
		place-items: center;
		padding: var(--musify-spacing-extra-large-plus);
	}
	@container application (min-width: 1025px) {
		:global([data-app-shell] .content-panel) > .mix-detail[data-page-content] {
			gap: var(--musify-spacing-small);
			padding-bottom: var(--musify-spacing-large);
		}
		.mix-controls {
			flex-basis: var(--musify-mix-controls-height-desktop);
			padding-block: var(--musify-spacing-minimal) var(--musify-mix-controls-desktop-padding-bottom);
		}
		.song-list {
			display: flex;
			flex-direction: column;
		}
	}

	@container application (max-width: 1024px) {
		.mix-detail {
			--musify-mix-search-height: var(--musify-mix-search-height-mobile);
			padding: var(--musify-spacing-medium) var(--musify-spacing-large) var(--musify-spacing-large);
		}
		.mix-controls {
			flex: 0 0 var(--musify-mix-controls-height-mobile);
			flex-direction: column;
			align-items: stretch;
			justify-content: flex-start;
			gap: var(--musify-spacing-small);
		}
		.mix-controls.empty-controls {
			flex-basis: var(--musify-mix-controls-height-mobile-empty);
			flex-direction: row;
			justify-content: flex-start;
		}
		.mix-search {
			flex: 0 0 var(--musify-mix-search-height-mobile);
			height: var(--musify-mix-search-height-mobile);
		}
		.songs.empty {
			min-height: var(--musify-mix-empty-min-height-mobile);
		}
	}
</style>
