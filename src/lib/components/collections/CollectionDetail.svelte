<script lang="ts">
	import Icon from '@iconify/svelte';
	import searchIcon from '@iconify-icons/ant-design/search-outlined';
	import playArrowIcon from '@iconify-icons/material-symbols/play-arrow';

	import CollectionHeader from '#lib/components/collections/CollectionHeader.svelte';
	import SongTable from '#lib/components/catalog/SongTable.svelte';
	import SearchField from '#lib/components/ui/SearchField.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import type { CatalogTrack } from '#lib/types/music';

	type Props = {
		title: string;
		subtitle: string | null;
		coverSrc: string | undefined;
		/** Uppercase label above the title, such as MIX or ALBUM. */
		categoryLabel: string;
		visibility: string;
		tracks: readonly CatalogTrack[];
		activeTrackId: string | null;
		isIllustrative: boolean;
		searchPlaceholder: string;
		emptyState: { title: string; description: string };
		exploreHref: string;
		onPlay: (tracks: readonly CatalogTrack[], index: number) => void;
	};

	let {
		title,
		subtitle,
		coverSrc,
		categoryLabel,
		visibility,
		tracks,
		activeTrackId,
		isIllustrative,
		searchPlaceholder,
		emptyState,
		exploreHref,
		onPlay
	}: Props = $props();

	let query = $state('');

	const filteredTracks = $derived(
		tracks.filter((track) =>
			`${track.title} ${track.artist}`.toLowerCase().includes(query.trim().toLowerCase())
		)
	);
	const durationSeconds = $derived(
		tracks.reduce((total, track) => total + track.durationSeconds, 0)
	);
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
	/>
	<div class="collection-controls" class:empty-controls={!tracks.length}>
		{#if tracks.length}
			<button
				class="play-collection"
				type="button"
				aria-label={`Play ${title}`}
				disabled={isIllustrative}
				onclick={() => onPlay(filteredTracks, 0)}><Icon icon={playArrowIcon} /></button
			>
		{/if}
		{#if tracks.length}
			<div class="collection-search">
				<SearchField
					label={`Search songs in ${title}`}
					placeholder={searchPlaceholder}
					icon={searchIcon}
					variant="table"
					style="--musify-search-field-height: var(--musify-collection-search-height); --musify-search-field-gap: var(--musify-spacing-small); --musify-search-field-padding-block: var(--musify-spacing-none); --musify-search-field-background: var(--musify-control-background, var(--musify-color-bg-surface));"
					inputStyle="--musify-search-field-font-size: var(--musify-font-size-small); --musify-search-field-line-height: var(--musify-line-height-large);"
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
					coverSize="small"
					collectionKind="mix"
					showToolbar={false}
					showRemove={false}
					{activeTrackId}
					playbackUnavailable={isIllustrative}
					removalPending
					onSelect={(index) => onPlay(filteredTracks, index)}
				/>
			</div>
		{:else}
			<div class="empty-area">
				<EmptyState
					{...emptyState}
					icon={searchIcon}
					actionLabel="Explore music"
					actionHref={exploreHref}
					centered
					contentSized
					badgeTone="raised"
				/>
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
		--musify-collection-search-height-mobile: 48px;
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
			padding: var(--musify-spacing-medium) var(--musify-spacing-extra-small)
				var(--musify-spacing-large);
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
