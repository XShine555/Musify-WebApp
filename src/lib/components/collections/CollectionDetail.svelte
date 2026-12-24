<script lang="ts">
	import { getContext, type Snippet } from 'svelte';
	import Icon from '@iconify/svelte';
	import searchIcon from '@iconify-icons/material-symbols/search';
	import playArrowIcon from '@iconify-icons/material-symbols/play-arrow';

	import CollectionHeader from '#lib/components/collections/CollectionHeader.svelte';
	import SongTable from '#lib/components/catalog/SongTable.svelte';
	import SearchField from '#lib/components/ui/SearchField.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import { filterTracks, sumDurations } from '#lib/data/tracks';
	import type { QueueContext } from '#lib/player/remote-queue';
	import { PLAYBACK_CONTEXT, type PlaybackSession } from '#lib/player/session.svelte.ts';
	import type { CatalogTrack } from '#lib/types/music';

	type Props = {
		title: string;
		subtitle: string | null;
		coverSrc: string | undefined;
		/** Uppercase label above the title, such as MIX or ALBUM. */
		categoryLabel: string;
		visibility: string;
		tracks: readonly CatalogTrack[];
		isPending?: boolean;
		searchPlaceholder: string;
		emptyState: { title: string; description: string };
		/** What the API continues with after the chosen song; null while it loads. */
		playbackContext: QueueContext | null;
		/** What the viewer can do with the collection, after the play button. */
		actions?: Snippet;
	};

	let {
		title,
		subtitle,
		coverSrc,
		categoryLabel,
		visibility,
		tracks,
		isPending = false,
		searchPlaceholder,
		emptyState,
		playbackContext,
		actions
	}: Props = $props();

	const playback = getContext<PlaybackSession>(PLAYBACK_CONTEXT);
	let query = $state('');

	const filteredTracks = $derived(filterTracks(tracks, query));
	const durationSeconds = $derived(sumDurations(tracks));

	function play(index: number) {
		playback.playFrom(playbackContext, {
			tracks: filteredTracks,
			index,
			isFiltered: query.trim() !== ''
		});
	}
</script>

<div data-page-content class="collection-detail">
	<CollectionHeader
		{title}
		description={subtitle}
		{coverSrc}
		{categoryLabel}
		count={tracks.length}
		{durationSeconds}
		{visibility}
		{isPending}
	/>
	<div
		class="collection-controls"
		class:empty-controls={!tracks.length}
		class:musify-skeleton={isPending}
		inert={isPending}
	>
		<div class="collection-actions">
			{#if tracks.length}
				<button
					class="play-collection"
					data-bone="shape"
					type="button"
					aria-label={`Play ${title}`}
					disabled={!filteredTracks.length}
					onclick={() => play(0)}><Icon icon={playArrowIcon} /></button
				>
			{/if}
			{@render actions?.()}
		</div>
		{#if tracks.length}
			<div class="collection-search" data-bone="shape">
				<SearchField
					label={`Search songs in ${title}`}
					placeholder={searchPlaceholder}
					icon={searchIcon}
					variant="table"
					style="--musify-search-field-height: var(--musify-collection-search-height); --musify-search-field-gap: var(--musify-spacing-small); --musify-search-field-padding-block: var(--musify-spacing-none); --musify-search-field-background: var(--musify-control-background, var(--musify-color-bg-surface));"
					textSize="small"
					bind:value={query}
				/>
			</div>
		{/if}
	</div>

	<section class="songs" class:empty={!tracks.length} aria-label={`${title} songs`}>
		{#if tracks.length}
			<div class="song-list">
				<SongTable
					tracks={filteredTracks}
					label={`${title} songs`}
					coverSize="small"
					onSelect={play}
				/>
			</div>
		{:else}
			<div class="empty-area">
				<EmptyState {...emptyState} icon={searchIcon} centered contentSized badgeTone="raised" />
			</div>
		{/if}
	</section>
</div>

<style>
	.collection-detail {
		--musify-collection-controls-height-default: 64px;
		--musify-collection-controls-height-desktop: var(--musify-collection-controls-height);
		--musify-collection-controls-height-mobile: 124px;
		--musify-collection-controls-height-mobile-empty: 64px;
		--musify-collection-search-width-desktop: 420px;
		--musify-collection-search-height: var(--musify-collection-controls-height);
		--musify-collection-search-height-mobile: var(--musify-field-height-compact);
		--musify-collection-detail-empty-min-height-desktop: 320px;
		--musify-collection-detail-empty-min-height-mobile: 400px;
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
	.collection-controls {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex: 0 0 var(--musify-collection-controls-height-default);
		min-width: 0;
		padding-block: var(--musify-spacing-extra-extra-small) var(--musify-spacing-small);
		padding-inline: 0;
		gap: var(--musify-spacing-medium);
	}
	.collection-actions {
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-extra-small);
	}
	.play-collection {
		box-sizing: border-box;
		display: grid;
		place-items: center;
		flex: 0 0 var(--musify-collection-search-height);
		width: var(--musify-collection-search-height);
		height: var(--musify-collection-search-height);
		padding: 0;
		border: 0;
		border-radius: var(--musify-radius-fully-rounded);
		background: var(--musify-color-accent-primary);
		color: var(--musify-color-text-on-accent);
	}
	.play-collection :global(svg) {
		width: var(--musify-icon-size-default);
		height: var(--musify-icon-size-default);
	}
	.play-collection:disabled {
		cursor: not-allowed;
		opacity: 0.5;
	}
	.collection-search {
		flex: 0 0 var(--musify-collection-search-width-desktop);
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
		min-height: var(--musify-collection-detail-empty-min-height-desktop);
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
		.collection-controls {
			flex-basis: var(--musify-collection-controls-height-desktop);
			padding-block: 0;
		}
		.song-list {
			display: flex;
			flex-direction: column;
		}
	}

	@container application (max-width: 1024px) {
		.collection-detail {
			--musify-collection-search-height: var(--musify-collection-search-height-mobile);
			padding: var(--musify-spacing-medium) var(--musify-page-gutter) var(--musify-spacing-large);
		}
		.collection-controls {
			flex: 0 0 var(--musify-collection-controls-height-mobile);
			flex-direction: column;
			align-items: stretch;
			justify-content: flex-start;
			gap: var(--musify-spacing-small);
		}
		.collection-controls.empty-controls {
			flex-basis: var(--musify-collection-controls-height-mobile-empty);
			flex-direction: row;
			justify-content: flex-start;
		}
		.collection-search {
			flex: 0 0 var(--musify-collection-search-height-mobile);
			height: var(--musify-collection-search-height-mobile);
		}
		.songs.empty {
			min-height: var(--musify-collection-detail-empty-min-height-mobile);
		}
	}
</style>
