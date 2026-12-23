<script lang="ts">
	import { getContext } from 'svelte';
	import { invalidate } from '$app/navigation';
	import searchIcon from '@iconify-icons/material-symbols/search';
	import Icon from '@iconify/svelte';
	import playArrowIcon from '@iconify-icons/material-symbols/play-arrow';
	import favoriteIcon from '@iconify-icons/material-symbols/favorite';

	import { PLACEHOLDER_TRACKS } from '#lib/data/placeholders';
	import { Streamed } from '#lib/utils/streamed.svelte.ts';
	import LoadingStatus from '#lib/components/ui/LoadingStatus.svelte';
	import LoadError from '#lib/components/ui/LoadError.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import CollectionHeader from '#lib/components/collections/CollectionHeader.svelte';
	import { formatCollectionDuration } from '#lib/data/tracks';
	import SongTable from '#lib/components/catalog/SongTable.svelte';
	import SearchField from '#lib/components/ui/SearchField.svelte';
	import { PLAYBACK_CONTEXT, type PlaybackSession } from '#lib/player/session.svelte.ts';
	import type { PageProps } from '#route-types/(app)/liked';

	let { data }: PageProps = $props();
	const playback = getContext<PlaybackSession>(PLAYBACK_CONTEXT);
	let query = $state('');
	let knownLikedTrackIds: readonly string[] | null = null;

	const likedTrackIds = $derived(playback.librarySnapshot?.likedTrackIds ?? null);
	const likedTrackIdSet = $derived(likedTrackIds && new Set(likedTrackIds));
	const favorites = new Streamed(() => data.favorites);
	const tracks = $derived(
		favorites.isPending
			? PLACEHOLDER_TRACKS
			: (favorites.value?.tracks ?? []).filter(
					(track) => data.isIllustrative || !likedTrackIdSet || likedTrackIdSet.has(track.id)
				)
	);
	const activeTrackId = $derived(
		playback.snapshot?.currentTrack?.id ?? data.illustrativePlayback?.tracks[0]?.id ?? null
	);
	const filteredTracks = $derived(
		tracks.filter((track) =>
			`${track.title} ${track.artist}`.toLowerCase().includes(query.trim().toLowerCase())
		)
	);
	const durationSeconds = $derived(
		tracks.reduce((total, track) => total + track.durationSeconds, 0)
	);
	const removalPending = $derived(
		data.isIllustrative || !likedTrackIds || Boolean(playback.librarySnapshot?.pendingLikeId)
	);

	// A song that stops being a favorite is filtered out above; only a new one has to be loaded.
	$effect(() => {
		if (!likedTrackIds || data.isIllustrative) {
			return;
		}

		const previousTrackIds = knownLikedTrackIds && new Set(knownLikedTrackIds);
		knownLikedTrackIds = likedTrackIds;

		if (previousTrackIds && likedTrackIds.some((trackId) => !previousTrackIds.has(trackId))) {
			void invalidate('app:favorites');
		}
	});

	function selectTrack(index: number) {
		playback.library?.cancelPlaylist();
		if (data.isIllustrative) {
			playback.controller?.prepareQueue(filteredTracks, index);

			return;
		}

		if (query.trim()) {
			void playback.controller?.playQueue(filteredTracks, index);
		} else {
			void playback.controller?.playContext({ type: 'Favorites' }, filteredTracks[index]);
		}
	}

	function removeTrack(trackId: string) {
		if (removalPending || !likedTrackIdSet?.has(trackId)) {
			return;
		}

		void playback.library?.toggleLike(trackId);
	}
</script>

<svelte:head><title>Favorites - Musify</title></svelte:head>

<div data-page-content class="favorites">
	{#if favorites.isPending}
		<LoadingStatus label="Loading favorite songs" />
	{/if}
	<header class="mobile-header">
		<div class="mobile-art"><Icon icon={favoriteIcon} /></div>
		<div class="mobile-info" class:musify-skeleton={favorites.isPending}>
			<span class="mobile-label">PLAYLIST</span>
			<h1>Favorites</h1>
			<p>Your favorite songs in one playlist</p>
			<span class="mobile-meta" data-bone="text"
				>{tracks.length}
				{tracks.length === 1 ? 'song' : 'songs'}{#if tracks.length}
					&nbsp;· {formatCollectionDuration(durationSeconds)} · Public{/if}</span
			>
		</div>
	</header>
	<div class="desktop-header">
		<CollectionHeader
			title="Favorites"
			description="Your favorite songs in one playlist"
			coverType="favorite"
			count={tracks.length}
			{durationSeconds}
			visibility="Public"
			isPending={favorites.isPending}
		/>
	</div>
	{#if tracks.length}
		<div class="controls" class:musify-skeleton={favorites.isPending} inert={favorites.isPending}>
			<button
				class="play"
				data-bone="shape"
				type="button"
				aria-label="Play favorites"
				disabled={data.isIllustrative}
				onclick={() => selectTrack(0)}><Icon icon={playArrowIcon} /></button
			>
			<div class="search" data-bone="shape">
				<SearchField
					label="Search favorite songs"
					placeholder="Search your liked songs"
					icon={searchIcon}
					variant="table"
					bind:value={query}
				/>
			</div>
		</div>
	{/if}

	<section class="songs" class:empty={!tracks.length} aria-label="Favorite songs">
		{#if tracks.length}
			<div class="song-list">
				<SongTable
					tracks={filteredTracks}
					coverSize="small"
					collectionKind="favorites"
					{activeTrackId}
					playbackUnavailable={data.isIllustrative}
					{removalPending}
					onSelect={selectTrack}
					onRemove={removeTrack}
				/>
			</div>
		{:else if favorites.errorMessage}
			<LoadError message={favorites.errorMessage} />
		{:else}
			<div class="empty-area">
				<EmptyState
					title="No favorites yet"
					description="Save the songs you love and they’ll show up here."
					icon={favoriteIcon}
					contentSized
					centered
					badgeTone="raised"
				/>
			</div>
		{/if}
	</section>
</div>

<style>
	.favorites {
		--musify-favorites-control-height: var(--musify-collection-controls-height);
		--musify-favorites-desktop-search-width: 420px;
		--musify-favorites-desktop-empty-min-height: 320px;
		--musify-favorites-mobile-empty-panel-height: 452px;
		--musify-favorites-mobile-art-size: 112px;
		--musify-favorites-mobile-art-icon-size: 40px;
		--musify-scrollbar-top-inset: 0px;
		margin-top: var(--musify-page-top-inset);
		box-sizing: border-box;
		height: calc(100% - var(--musify-page-top-inset));
		min-height: 0;
		overflow-y: auto;
		padding: 0 var(--musify-page-gutter);
	}
	.desktop-header {
		display: contents;
	}
	.mobile-header {
		display: none;
	}
	.controls {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex: 0 0 auto;
		min-height: var(--musify-favorites-control-height);
		gap: var(--musify-spacing-medium);
	}
	.search {
		--musify-search-field-height: var(--musify-favorites-control-height);
		--musify-search-field-gap: var(--musify-spacing-small);
		--musify-search-field-padding-block: var(--musify-spacing-none);
		--musify-search-field-background: var(
			--musify-control-background,
			var(--musify-color-bg-surface)
		);
		--musify-search-field-font-size: var(--musify-font-size-small);
		--musify-search-field-line-height: var(--musify-line-height-large);
		flex: 0 0 var(--musify-favorites-desktop-search-width);
		min-width: 0;
	}
	.play {
		display: grid;
		place-items: center;
		flex: none;
		width: var(--musify-favorites-control-height);
		height: var(--musify-favorites-control-height);
		padding: 0;
		border: 0;
		border-radius: var(--musify-radius-fully-rounded);
		background: var(--musify-color-accent-primary);
		color: var(--musify-color-text-on-accent);
	}
	.play:disabled {
		cursor: not-allowed;
		opacity: 0.5;
	}
	.play :global(svg) {
		width: var(--musify-icon-size-default);
		height: var(--musify-icon-size-default);
	}
	.songs {
		flex-shrink: 0;
		min-width: 0;
	}
	/* The empty surface fills the space left under the header instead of a fixed design height. */
	.songs.empty {
		display: grid;
		flex: 1 1 auto;
		min-height: var(--musify-favorites-desktop-empty-min-height);
		background: var(--musify-section-background, var(--musify-color-bg-surface));
		border-radius: var(--musify-radius-large);
	}
	.empty-area {
		--musify-empty-state-height: 100%;
		--musify-empty-state-padding: var(--musify-spacing-extra-large-plus);
		display: grid;
		width: 100%;
		height: 100%;
		place-items: center;
		padding: 0;
	}
	@container application (min-width: 1025px) {
		:global([data-app-shell] .content-panel) > .favorites[data-page-content] {
			display: flex;
			flex-direction: column;
		}
		.songs:not(.empty) {
			display: flex;
			flex: 1 0 auto;
			min-height: 0;
		}
		.song-list {
			display: flex;
			flex: 1;
			flex-direction: column;
			min-width: 0;
		}
	}

	@container application (max-width: 1024px) {
		.favorites {
			--musify-favorites-control-height: var(--musify-field-height-compact);
			display: flex;
			flex-direction: column;
			gap: var(--musify-spacing-large);
			padding: var(--musify-spacing-medium) var(--musify-page-gutter) var(--musify-spacing-large);
		}
		.desktop-header {
			display: none;
		}
		.search {
			--musify-search-field-gap: var(--musify-spacing-extra-small);
			--musify-search-field-font-size: var(--musify-font-size-label);
			--musify-search-field-line-height: var(--musify-line-height-heading-small);
			flex: 1;
		}
		.songs.empty {
			flex: 0 0 var(--musify-favorites-mobile-empty-panel-height);
		}
		.empty-area {
			--musify-empty-state-padding: var(--musify-spacing-large);
			--musify-empty-state-gap: var(--musify-spacing-medium);
			--musify-empty-state-justify-content: center;
		}
		.mobile-header {
			display: flex;
			align-items: center;
			gap: var(--musify-spacing-medium);
		}
		.mobile-art {
			display: grid;
			place-items: center;
			flex: 0 0 var(--musify-favorites-mobile-art-size);
			height: var(--musify-favorites-mobile-art-size);
			border-radius: var(--musify-radius-large);
			background: var(--musify-color-bg-image-placeholder);
			color: var(--musify-color-text-primary);
		}
		.mobile-info {
			display: flex;
			flex-direction: column;
			gap: var(--musify-spacing-extra-small);
			min-width: 0;
		}
		.mobile-info h1,
		.mobile-info p {
			margin: 0;
		}
		.mobile-info h1 {
			font-size: var(--musify-font-size-page-title);
			line-height: var(--musify-line-height-page-title);
			letter-spacing: var(--musify-letter-spacing-tight08);
		}
		.mobile-info p {
			color: var(--musify-color-text-secondary);
			font-size: var(--musify-font-size-small);
			line-height: var(--musify-line-height-large);
		}
		.mobile-label,
		.mobile-meta {
			color: var(--musify-color-text-secondary);
			font-size: var(--musify-font-size-extra-small);
			line-height: var(--musify-line-height-medium);
		}
		.mobile-label {
			font-size: var(--musify-font-size-caption);
			letter-spacing: var(--musify-letter-spacing-wide04);
			font-weight: var(--musify-font-weight-medium);
		}
		.mobile-art :global(svg) {
			width: var(--musify-favorites-mobile-art-icon-size);
			height: var(--musify-favorites-mobile-art-icon-size);
		}
	}
</style>
