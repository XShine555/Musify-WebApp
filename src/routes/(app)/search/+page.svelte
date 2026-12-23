<script lang="ts">
	import { getContext } from 'svelte';
	import { page } from '$app/state';
	import searchIcon from '@iconify-icons/material-symbols/search';

	import {
		PLACEHOLDER_ALBUMS,
		PLACEHOLDER_PLAYLISTS,
		PLACEHOLDER_TRACKS,
		PLACEHOLDER_USERS
	} from '#lib/data/placeholders';
	import { Streamed } from '#lib/utils/streamed.svelte.ts';
	import LoadingStatus from '#lib/components/ui/LoadingStatus.svelte';
	import LoadError from '#lib/components/ui/LoadError.svelte';
	import InfiniteScrollTrigger from '#lib/components/ui/InfiniteScrollTrigger.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import GenrePill from '#lib/components/catalog/GenrePill.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import SearchOverview from '#lib/components/search/SearchOverview.svelte';
	import AlbumGallery from '#lib/components/albums/AlbumGallery.svelte';
	import SongResults from '#lib/components/catalog/SongResults.svelte';
	import UserResults from '#lib/components/search/UserResults.svelte';
	import { isAlbumSummary, type AlbumSummary } from '#lib/data/albums';
	import {
		isSearchUser,
		parseSearchPage,
		type SearchCounts,
		type SearchUser
	} from '#lib/data/search';
	import { isCatalogTrack } from '#lib/data/tracks';
	import { genreDisplayName } from '#lib/data/genre-display';
	import { PLAYBACK_CONTEXT, type PlaybackSession } from '#lib/player/session.svelte.ts';
	import { resolveTheme } from '#lib/theme/navigation';
	import type { CatalogTrack } from '#lib/types/music';
	import type { HasNextItemPage } from '#lib/types/pagination';
	import type { PageProps } from '#route-types/(app)/search';
	import { InfinitePages } from '#lib/utils/infinite-pages.svelte.ts';
	import { resolveHref } from '#lib/utils/resolve-href';

	const ILLUSTRATIVE_LOADING_DURATION_MS = 6000;
	const LOADING_PLACEHOLDER_COUNT = 2;
	const RESULT_LABELS = { songs: 'song', albums: 'album', users: 'user' };
	// Every category stays in place, as a placeholder, until its count is known.
	const PENDING_COUNTS: SearchCounts = { songs: 1, albums: 1, playlists: 1, users: 1 };

	let { data }: PageProps = $props();
	const playback = getContext<PlaybackSession>(PLAYBACK_CONTEXT);
	function createPlaceholderOverview() {
		const tracks = PLACEHOLDER_TRACKS.slice(1, 5);

		return {
			topResult: PLACEHOLDER_TRACKS[0],
			tracks,
			trackCount: tracks.length,
			albums: PLACEHOLDER_ALBUMS,
			albumCount: PLACEHOLDER_ALBUMS.length,
			playlists: PLACEHOLDER_PLAYLISTS,
			playlistCount: PLACEHOLDER_PLAYLISTS.length,
			users: PLACEHOLDER_USERS,
			userCount: PLACEHOLDER_USERS.length
		};
	}

	const results = new Streamed(() => data.results);
	const overview = $derived(
		results.value?.overview ??
			(results.isPending && data.category === 'all' ? createPlaceholderOverview() : null)
	);
	const search = $derived(results.value?.search ?? null);
	const albumSearch = $derived(results.value?.albumSearch ?? null);
	const userSearch = $derived(results.value?.userSearch ?? null);
	const counts = $derived(results.value?.counts ?? (results.isPending ? PENDING_COUNTS : null));
	const trackPages = createResultPages<CatalogTrack>({
		endpoint: '/api/search',
		itemsKey: 'tracks',
		isItem: isCatalogTrack,
		readKey: (track) => track.id,
		readFirstPage: () => ({
			items: search?.tracks ?? [],
			pageNumber: search?.pageNumber ?? 1,
			totalItemCount: search?.totalItemCount ?? 0,
			hasNextPage: search?.hasNextPage ?? false
		}),
		readGenre: () => data.genre
	});
	const userPages = createResultPages<SearchUser>({
		endpoint: '/api/search/users',
		itemsKey: 'users',
		isItem: isSearchUser,
		readKey: (user) => user.id,
		readFirstPage: () => ({
			items: userSearch?.users ?? [],
			pageNumber: userSearch?.pageNumber ?? 1,
			totalItemCount: userSearch?.totalItemCount ?? 0,
			hasNextPage: userSearch?.hasNextPage ?? false
		}),
		readGenre: () => undefined
	});
	const albumPages = createResultPages<AlbumSummary>({
		endpoint: '/api/search/albums',
		itemsKey: 'albums',
		isItem: isAlbumSummary,
		readKey: (album) => album.id,
		readFirstPage: () => ({
			items: albumSearch?.albums ?? [],
			pageNumber: albumSearch?.pageNumber ?? 1,
			totalItemCount: albumSearch?.totalItemCount ?? 0,
			hasNextPage: albumSearch?.hasNextPage ?? false
		}),
		readGenre: () => undefined
	});
	const resultPages = $derived.by(() => {
		switch (data.category) {
			case 'users':
				return userPages;
			case 'albums':
				return albumPages;
			case 'all':
			case 'songs':
				return trackPages;
		}
	});
	const theme = $derived(resolveTheme(page.url));
	const categoryTitle = $derived.by(() => {
		switch (data.category) {
			case 'all':
				return 'Search';
			case 'users':
				return 'Users';
			case 'albums':
				return 'Albums';
			case 'songs':
				return 'Songs';
		}
	});
	const categoryResultSubtitle = $derived.by(() => {
		if (results.isPending) {
			return data.query ? `Searching for “${data.query}”…` : 'Searching…';
		}

		if (data.category === 'all') {
			return data.query
				? `Results for “${data.query}”`
				: 'Find songs, albums, playlists and users.';
		}

		const label = RESULT_LABELS[data.category];
		const count = resultPages.totalItemCount;
		const resultsLabel = `${count} ${count === 1 ? label : `${label}s`} found`;

		if (data.query) {
			return `${resultsLabel} for “${data.query}”`;
		}

		return data.genre ? `${resultsLabel} in ${genreDisplayName(data.genre)}` : resultsLabel;
	});
	const resultCounts = $derived({
		songs: counts?.songs ?? 0,
		albums: counts?.albums ?? 0,
		playlists: counts?.playlists ?? 0,
		users: counts?.users ?? 0,
		all: counts ? counts.songs + counts.albums + counts.playlists + counts.users : 0
	});
	const hasNoResults = $derived.by(() => {
		if (!results.value) {
			return false;
		}

		if (hasNoGenreResults) {
			return true;
		}

		if (!data.query.trim()) {
			return false;
		}

		return data.category === 'users' || data.category === 'albums'
			? resultPages.totalItemCount === 0
			: resultCounts.all === 0;
	});
	const hasNoGenreResults = $derived(
		Boolean(results.value) &&
			data.category === 'songs' &&
			Boolean(data.genre) &&
			trackPages.totalItemCount === 0
	);
	function categoryHref(category: string) {
		const parameters = new URLSearchParams({ query: data.query, category });
		if (data.genre && category === 'songs') {
			parameters.set('genre', data.genre);
		}

		if (theme === 'light') {
			parameters.set('theme', theme);
		}

		return '/search?' + parameters;
	}
	function canNavigateToCategory(category: string) {
		return (
			category === 'all' || category === 'songs' || category === 'albums' || category === 'users'
		);
	}
	const filters = [
		{ label: 'All', category: 'all' },
		{ label: 'Songs', category: 'songs' },
		{ label: 'Albums', category: 'albums' },
		{ label: 'Playlists', category: 'playlists' },
		{ label: 'Users', category: 'users' }
	] as const;
	const availableFilters = $derived(
		filters.filter(
			(filter) => resultCounts[filter.category] > 0 && !(filter.category === 'all' && hasNoResults)
		)
	);

	/** Appends the later pages of one search list, which reports `hasNextPage` instead of a page size. */
	function createResultPages<Item>(options: {
		endpoint: string;
		itemsKey: string;
		isItem: (item: unknown) => item is Item;
		readKey: (item: Item) => string;
		readFirstPage: () => HasNextItemPage<Item>;
		readGenre: () => string | undefined;
	}): InfinitePages<Item> {
		const pages: InfinitePages<Item> = new InfinitePages({
			readFirstPage: options.readFirstPage,
			readKey: options.readKey,
			fetchPage: async (pageNumber, signal) => {
				if (data.isIllustrative) {
					// Holds the loading state for a while so the illustrative page can show it; no request is sent.
					await new Promise((resolve) => setTimeout(resolve, ILLUSTRATIVE_LOADING_DURATION_MS));

					return {
						items: [],
						pageNumber,
						totalItemCount: pages.totalItemCount,
						hasNextPage: false
					};
				}

				const query = data.query;
				const genre = options.readGenre();
				const parameters = new URLSearchParams({ query, page: String(pageNumber) });

				if (genre) {
					parameters.set('genre', genre);
				}

				const response = await fetch(`${options.endpoint}?${parameters}`, {
					cache: 'no-store',
					signal
				});

				if (!response.ok) {
					throw new Error('Search request failed.');
				}

				const result = parseSearchPage(await response.json(), {
					itemsKey: options.itemsKey,
					isItem: options.isItem
				});

				if (result.query !== query || result.pageNumber !== pageNumber) {
					throw new Error('Unexpected search page.');
				}

				return result;
			}
		});

		return pages;
	}

	/** The loaded items, with placeholder rows while the first or the next page is on the way. */
	function listRows<Item>(pages: InfinitePages<Item>, placeholders: Item[]): Item[] {
		if (results.isPending) {
			return placeholders;
		}

		return pages.isLoading
			? [...pages.items, ...placeholders.slice(0, LOADING_PLACEHOLDER_COUNT)]
			: pages.items;
	}

	const isTopResultCurrent = $derived(
		Boolean(overview?.topResult) && playback.snapshot?.currentTrack?.id === overview?.topResult?.id
	);
	const isTopResultPlaying = $derived(isTopResultCurrent && Boolean(playback.snapshot?.isPlaying));

	function toggleTopResult() {
		const topResult = overview?.topResult;
		if (data.isIllustrative || !topResult) {
			return;
		}

		if (isTopResultPlaying) {
			playback.controller?.pause();
		} else if (isTopResultCurrent) {
			void playback.controller?.resume();
		} else {
			selectTrack(topResult.id);
		}
	}

	function selectTrack(trackId: string) {
		if (data.isIllustrative) {
			return;
		}

		// The overview lists its top result apart from the other songs.
		const topResult = overview?.topResult;
		const tracks = overview?.tracks ?? trackPages.items;
		const track =
			topResult?.id === trackId ? topResult : tracks.find((item) => item.id === trackId);
		if (!track) {
			return;
		}

		playback.library?.cancelPlaylist();

		void playback.controller?.playContext({ type: 'Track', id: track.id }, track);
	}
</script>

<svelte:head
	><title>{data.query.trim() ? `“${data.query.trim()}” - Search` : 'Search'} - Musify</title
	></svelte:head
>

<div data-page-content class="search-page" data-category={data.category}>
	<div class="content" class:empty-results={hasNoResults}>
		<PageHeader title={categoryTitle} description={categoryResultSubtitle} />

		{#if availableFilters.length > 0}
			<div
				class="filters"
				aria-label="Search categories"
				class:musify-skeleton={results.isPending}
				inert={results.isPending}
			>
				{#each availableFilters as filter (filter.category)}
					{#if filter.category === data.category || !canNavigateToCategory(filter.category)}
						<button
							type="button"
							class="filter"
							data-bone="shape"
							class:active={data.category === filter.category}
							aria-current={data.category === filter.category ? 'page' : undefined}
							disabled><GenrePill label={filter.label} variant="neutral" /></button
						>
					{:else}
						<a class="filter" data-bone="shape" href={resolveHref(categoryHref(filter.category))}
							><GenrePill label={filter.label} variant="neutral" /></a
						>
					{/if}
				{/each}
			</div>
		{/if}

		{#if results.isPending}
			<LoadingStatus label="Searching" />
		{/if}
		{#if results.errorMessage}
			<LoadError message={results.errorMessage} />
		{:else if hasNoResults}
			<EmptyState
				title={hasNoGenreResults
					? `No songs found for ${genreDisplayName(data.genre ?? '')}`
					: 'No results found'}
				description={hasNoGenreResults
					? 'Try another genre or remove the genre filter.'
					: 'Try a different search or check your spelling.'}
				icon={searchIcon}
				centered
			/>
		{:else}
			{#if data.category === 'users'}
				<section class="results" aria-label="User results" aria-busy={resultPages.isLoading}>
					<UserResults users={listRows(userPages, PLACEHOLDER_USERS)} {theme} />
				</section>
			{:else if data.category === 'albums'}
				<section class="results" aria-label="Album results" aria-busy={resultPages.isLoading}>
					<AlbumGallery
						albums={listRows(albumPages, PLACEHOLDER_ALBUMS)}
						isIllustrative={data.isIllustrative}
					/>
				</section>
			{:else if data.category === 'all' && overview}<SearchOverview
					results={overview}
					{theme}
					{categoryHref}
					playbackUnavailable={data.isIllustrative}
					isIllustrative={data.isIllustrative}
					{isTopResultPlaying}
					onSelect={selectTrack}
					onToggleTopResult={toggleTopResult}
				/>{:else}
				<section
					class="results"
					class:song-list={data.category === 'songs'}
					aria-label="Song results"
					aria-busy={resultPages.isLoading}
				>
					<SongResults
						tracks={listRows(trackPages, PLACEHOLDER_TRACKS)}
						playbackUnavailable={data.isIllustrative}
						onSelect={selectTrack}
					/>
				</section>
			{/if}
		{/if}

		{#if data.category !== 'all' && !results.errorMessage}
			<InfiniteScrollTrigger
				hasMore={resultPages.hasMore}
				isLoading={resultPages.isLoading}
				hasError={resultPages.hasError}
				onLoadMore={() => void resultPages.loadMore()}
				onRetry={() => void resultPages.retry()}
			/>
		{/if}
	</div>
</div>

<style>
	.search-page {
		--musify-search-page-padding-inline-desktop: var(--musify-page-gutter-desktop);
		--musify-search-page-padding-block-end-desktop: 13px;
		--musify-search-filter-height: 32px;
		--musify-search-filter-min-width: 72px;
		--musify-search-empty-state-height-compact: 304px;
		--musify-scrollbar-top-inset: 0px;
		margin-top: var(--musify-page-top-inset);
		box-sizing: border-box;
		height: calc(100% - var(--musify-page-top-inset));
		overflow: auto;
		padding: 0 var(--musify-search-page-padding-inline-desktop)
			var(--musify-search-page-padding-block-end-desktop);
		overscroll-behavior: contain;
	}
	.content {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-medium);
		padding-bottom: var(--musify-spacing-large);
	}
	.filters {
		--musify-genre-pill-height: var(--musify-search-filter-height);
		--musify-genre-pill-min-width: var(--musify-search-filter-min-width);
		--musify-genre-pill-box-sizing: border-box;
		--musify-genre-pill-padding-block: 6px;
		--musify-genre-pill-padding-inline: var(--musify-spacing-small);
		--musify-genre-pill-neutral-padding-right: 10px;
		--musify-genre-pill-font-size: var(--musify-font-size-small);
		--musify-genre-pill-font-weight: var(--musify-font-weight-medium);
		--musify-genre-pill-line-height: var(--musify-line-height-large);
		--musify-genre-pill-neutral-background: var(
			--musify-control-background,
			var(--musify-color-bg-surface)
		);
		--musify-genre-pill-neutral-text-color: var(--musify-color-text-secondary);
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-small);
		/* The page header already ends with a small inset; pull the filters up so the space above them matches the space below. */
		margin-top: calc(-1 * var(--musify-spacing-extra-small));
	}
	.filters button,
	.filter {
		display: inline-flex;
		align-items: center;
		padding: 0;
		border: 0;
		border-radius: var(--musify-radius-small);
		background: transparent;
		color: inherit;
		font-family: inherit;
		text-decoration: none;
	}
	.filter.active {
		--musify-genre-pill-neutral-background: var(--musify-color-bg-on-raised);
		--musify-genre-pill-neutral-text-color: var(--musify-color-text-primary);
	}
	.filters button:disabled {
		cursor: default;
	}
	.results {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-medium);
	}
	.results.song-list {
		--musify-song-results-grid-template-columns: repeat(auto-fit, minmax(min(100%, 389px), 1fr));
		--musify-empty-cover-icon-display: none;
		--musify-empty-cover-radius: var(--musify-radius-small);
	}

	@container application (max-width: 1024px) {
		.search-page {
			padding: var(--musify-spacing-medium) var(--musify-page-gutter) var(--musify-spacing-large);
		}
		.filters {
			--musify-genre-pill-neutral-padding-right: var(--musify-spacing-compact);
			min-height: 0;
			margin-top: 0;
			align-content: flex-start;
			flex-wrap: wrap;
			gap: var(--musify-spacing-extra-small) var(--musify-spacing-small);
		}
		.content.empty-results {
			gap: var(--musify-spacing-large);
			--musify-empty-state-height: var(--musify-search-empty-state-height-compact);
		}
		.results.song-list {
			--musify-song-results-grid-template-columns: minmax(0, 1fr);
			--musify-song-results-row-height: 88px;
			--musify-song-results-cover-size: 64px;
		}
	}
</style>
