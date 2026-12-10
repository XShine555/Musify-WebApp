<script lang="ts">
	import { getContext } from 'svelte';
	import { SvelteURLSearchParams } from 'svelte/reactivity';

	import { page } from '$app/state';
	import searchIcon from '@iconify-icons/material-symbols/search';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import LoadingIndicator from '#lib/components/ui/LoadingIndicator.svelte';
	import GenrePill from '#lib/components/catalog/GenrePill.svelte';
	import SearchOverview from '#lib/components/search/SearchOverview.svelte';
	import SongResults from '#lib/components/catalog/SongResults.svelte';
	import UserResults from '#lib/components/search/UserResults.svelte';
	import { parseSearchPage, parseSearchUserPage, type SearchUser } from '#lib/data/search';
	import { genreDisplayName } from '#lib/data/genre-display';
	import { PLAYBACK_CONTEXT, type PlaybackSession } from '#lib/player/session.svelte.ts';
	import { resolveTheme, themeHref } from '#lib/theme/navigation';
	import type { CatalogTrack } from '#lib/types/music';
	import type { PageProps } from '#route-types/(app)/search';
	import { resolveHref } from '#lib/utils/resolve-href.ts';

	const ILLUSTRATIVE_LOADING_DURATION_MS = 6000;

	let { data }: PageProps = $props();
	const playback = getContext<PlaybackSession>(PLAYBACK_CONTEXT);
	let tracks: CatalogTrack[] = $derived(data.search.tracks);
	let users: SearchUser[] = $state([]);
	let nextPage = $derived(data.search.pageNumber + 1);
	let hasNextPage = $derived(data.search.hasNextPage);
	let nextUserPage = $state(1);
	let hasNextUserPage = $state(false);
	let isLoading = $state(false);
	let hasLoadError = $state(false);
	let scrollRegion = $state<HTMLDivElement>();
	let endMarker = $state<HTMLDivElement>();
	let pendingRequest: AbortController | null = null;
	const userCount = $derived(data.userSearch?.totalItemCount ?? data.overview?.userCount ?? 0);
	const theme = $derived(resolveTheme(page.url));
	const categoryResultSubtitle = $derived.by(() => {
		if (data.category === 'all') {
			return data.search.query
				? `Results for “${data.search.query}”`
				: 'Find songs, albums, playlists and users.';
		}

		const label = data.category === 'users' ? 'user' : 'song';
		const count = data.category === 'users' ? userCount : data.search.totalItemCount;
		const resultsLabel = `${count} ${count === 1 ? label : `${label}s`} found`;

		if (data.search.query) {
			return `${resultsLabel} for “${data.search.query}”`;
		}

		return data.search.genre
			? `${resultsLabel} in ${genreDisplayName(data.search.genre)}`
			: resultsLabel;
	});
	const resultCounts = $derived({
		all: data.overview
			? (data.overview.topResult ? 1 : 0) +
				data.overview.trackCount +
				data.overview.albumCount +
				data.overview.playlistCount +
				data.overview.userCount
			: (data.userSearch?.totalItemCount ?? data.search.totalItemCount),
		songs: data.overview
			? data.overview.trackCount + (data.overview.topResult ? 1 : 0)
			: data.category === 'users'
				? 0
				: data.search.totalItemCount,
		albums: data.overview?.albumCount ?? 0,
		playlists: data.overview?.playlistCount ?? 0,
		users: data.userSearch?.totalItemCount ?? data.overview?.userCount ?? 0
	});
	const hasNoResults = $derived.by(() => {
		if (
			data.category === 'songs' &&
			Boolean(data.search.genre) &&
			data.search.totalItemCount === 0
		) {
			return true;
		}

		if (!data.search.query.trim()) {
			return false;
		}

		if (data.category === 'all') {
			return resultCounts.all === 0;
		}

		if (data.category === 'users') {
			return userCount === 0;
		}

		return resultCounts.all === 0;
	});
	const hasNoGenreResults = $derived(
		data.category === 'songs' && Boolean(data.search.genre) && data.search.totalItemCount === 0
	);
	const hasNextResultsPage = $derived(data.category === 'users' ? hasNextUserPage : hasNextPage);
	function categoryHref(category: string) {
		const parameters = new SvelteURLSearchParams({ query: data.search.query, category });
		if (data.search.genre && category === 'songs') {
			parameters.set('genre', data.search.genre);
		}

		if (theme === 'light') {
			parameters.set('theme', theme);
		}

		return '/search?' + parameters;
	}
	function canNavigateToCategory(category: string) {
		return category === 'all' || category === 'songs' || category === 'users';
	}
	const filters = [
		{ label: 'All', category: 'all' },
		{ label: 'Songs', category: 'songs' },
		{ label: 'Albums', category: 'albums' },
		{ label: 'Playlists', category: 'playlists' },
		{ label: 'Users', category: 'users' }
	] as const;
	const availableFilters = $derived(filters.filter((filter) => resultCounts[filter.category] > 0));

	$effect(() => {
		const search = data.search;
		const userSearch = data.userSearch;
		pendingRequest?.abort();
		pendingRequest = null;
		tracks = search.tracks;
		users = userSearch?.users ?? [];
		nextPage = search.pageNumber + 1;
		hasNextPage = search.hasNextPage;
		nextUserPage = (userSearch?.pageNumber ?? 1) + 1;
		hasNextUserPage = userSearch?.hasNextPage ?? false;
		isLoading = false;
		hasLoadError = false;

		return () => {
			pendingRequest?.abort();
		};
	});

	$effect(() => {
		if (!scrollRegion || !endMarker || !hasNextResultsPage || isLoading || hasLoadError) {
			return;
		}

		const observer = new IntersectionObserver(
			(entries) => {
				if (entries.some((entry) => entry.isIntersecting)) {
					void loadNextPage();
				}
			},
			{ root: scrollRegion }
		);
		observer.observe(endMarker);

		return () => observer.disconnect();
	});

	async function loadNextPage() {
		if (data.category === 'users') {
			await loadNextUserSearchPage();

			return;
		}

		if (isLoading || !hasNextPage || hasLoadError) {
			return;
		}

		if (data.isIllustrative) {
			await showIllustrativeLoading();

			return;
		}

		const request = new AbortController();
		pendingRequest = request;
		isLoading = true;
		const query = data.search.query;
		const requestedPage = nextPage;

		try {
			const parameters = new SvelteURLSearchParams({ query, page: String(requestedPage) });
			if (data.search.genre) {
				parameters.set('genre', data.search.genre);
			}

			const response = await fetch(`/api/search?${parameters}`, {
				cache: 'no-store',
				signal: request.signal
			});

			if (!response.ok) {
				throw new Error('Search request failed.');
			}

			const result = parseSearchPage(await response.json());

			if (result.query !== query || result.pageNumber !== requestedPage) {
				throw new Error('Unexpected search page.');
			}

			if (!request.signal.aborted && pendingRequest === request) {
				// Offset pages can repeat a song when the catalog changes between requests.
				const loadedTrackIds = new Set(tracks.map((track) => track.id));
				tracks = [...tracks, ...result.tracks.filter((track) => !loadedTrackIds.has(track.id))];
				nextPage = result.pageNumber + 1;
				hasNextPage = result.hasNextPage;
			}
		} catch {
			if (!request.signal.aborted) {
				hasLoadError = true;
			}
		} finally {
			if (pendingRequest === request) {
				pendingRequest = null;
				isLoading = false;
			}
		}
	}

	/** Holds the loading state for a while so the illustrative page can show it; no request is sent. */
	async function showIllustrativeLoading() {
		const request = new AbortController();
		pendingRequest = request;
		isLoading = true;

		await new Promise((resolve) => setTimeout(resolve, ILLUSTRATIVE_LOADING_DURATION_MS));

		if (pendingRequest === request) {
			pendingRequest = null;
			isLoading = false;
			hasNextPage = false;
			hasNextUserPage = false;
		}
	}

	async function loadNextUserSearchPage() {
		if (isLoading || !hasNextUserPage || hasLoadError) {
			return;
		}

		if (data.isIllustrative) {
			await showIllustrativeLoading();

			return;
		}

		const request = new AbortController();
		pendingRequest = request;
		isLoading = true;
		const query = data.search.query;
		const requestedPage = nextUserPage;

		try {
			const parameters = new SvelteURLSearchParams({ query, page: String(requestedPage) });
			const response = await fetch(`/api/search/users?${parameters}`, {
				cache: 'no-store',
				signal: request.signal
			});

			if (!response.ok) {
				throw new Error('User search request failed.');
			}

			const result = parseSearchUserPage(await response.json());

			if (result.query !== query || result.pageNumber !== requestedPage) {
				throw new Error('Unexpected user search page.');
			}

			if (!request.signal.aborted && pendingRequest === request) {
				users = [...users, ...result.users];
				nextUserPage = result.pageNumber + 1;
				hasNextUserPage = result.hasNextPage;
			}
		} catch {
			if (!request.signal.aborted) {
				hasLoadError = true;
			}
		} finally {
			if (pendingRequest === request) {
				pendingRequest = null;
				isLoading = false;
			}
		}
	}

	const isTopResultCurrent = $derived(
		Boolean(data.overview?.topResult) &&
			playback.snapshot?.currentTrack?.id === data.overview?.topResult?.id
	);
	const isTopResultPlaying = $derived(isTopResultCurrent && Boolean(playback.snapshot?.isPlaying));

	function toggleTopResult() {
		const topResult = data.overview?.topResult;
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
		const topResult = data.category === 'all' ? data.overview?.topResult : null;
		const queue: CatalogTrack[] = topResult ? [topResult, ...tracks] : tracks;
		const playableTracks = queue.filter((track) => track.playbackAvailable !== false);
		const index = playableTracks.findIndex((track) => track.id === trackId);
		if (index < 0) {
			return;
		}

		playback.library?.cancelPlaylist();

		void playback.controller?.playQueue(playableTracks, index);
	}
</script>

<svelte:head
	><title
		>{data.search.query.trim() ? `“${data.search.query.trim()}” - Search` : 'Search'} - Musify</title
	></svelte:head
>

<div data-page-content class="search-page" data-category={data.category} bind:this={scrollRegion}>
	<div class="content" class:empty-results={hasNoResults}>
		<header class="results-header">
			<h2>
				{data.category === 'all' ? 'Search' : data.category === 'users' ? 'Users' : 'Songs'}
			</h2>
			{#if categoryResultSubtitle}
				<p>{categoryResultSubtitle}</p>
			{/if}
		</header>

		{#if availableFilters.length > 0}
			<div class="filters" aria-label="Search categories">
				{#each availableFilters as filter (filter.category)}
					{#if filter.category === data.category || !canNavigateToCategory(filter.category)}
						<button
							type="button"
							class="filter"
							class:active={data.category === filter.category}
							aria-current={data.category === filter.category ? 'page' : undefined}
							disabled><GenrePill label={filter.label} variant="neutral" /></button
						>
					{:else}
						<a class="filter" href={resolveHref(categoryHref(filter.category))}
							><GenrePill label={filter.label} variant="neutral" /></a
						>
					{/if}
				{/each}
			</div>
		{/if}

		{#if hasNoResults}
			<EmptyState
				title={hasNoGenreResults
					? `No songs found for ${genreDisplayName(data.search.genre ?? '')}`
					: 'No results found'}
				description={hasNoGenreResults
					? 'Try another genre or remove the genre filter.'
					: 'Try a different search or check your spelling.'}
				icon={searchIcon}
				actionLabel="Explore music"
				actionHref={themeHref('/explore', theme)}
				centered
			/>
		{:else}
			{#if data.category === 'users'}
				<section class="results" aria-label="User results" aria-busy={isLoading}>
					<UserResults {users} {theme} />
					<div class="end-marker" bind:this={endMarker} aria-hidden="true"></div>
				</section>
			{:else if data.category === 'all' && data.overview}<SearchOverview
					results={data.overview}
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
					aria-busy={isLoading}
				>
					<SongResults {tracks} playbackUnavailable={data.isIllustrative} onSelect={selectTrack} />
					{#if hasNextResultsPage}<div
							class="end-marker"
							bind:this={endMarker}
							aria-hidden="true"
						></div>{/if}
				</section>
			{/if}
		{/if}

		{#if isLoading}
			<LoadingIndicator />
		{/if}
	</div>
</div>

<style>
	.search-page {
		--musify-search-page-padding-inline-desktop: 38px;
		--musify-search-page-padding-block-end-desktop: 13px;
		--musify-search-results-header-height: 60px;
		--musify-search-filters-height: 44px;
		--musify-search-filters-min-height-songs-compact: 84px;
		--musify-search-filter-height: 32px;
		--musify-search-filter-height-songs-compact: 38px;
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
		--musify-search-overview-margin-block-start: 0px;
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-medium);
		padding-bottom: var(--musify-spacing-large);
	}
	.results-header {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
		height: var(--musify-search-results-header-height);
	}
	h2,
	p {
		margin: 0;
	}
	h2 {
		font-size: var(--musify-font-size-page-title);
		font-weight: var(--musify-font-weight-semi-bold);
		line-height: var(--musify-line-height-page-title);
	}
	p {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
	}
	.filters {
		--musify-genre-pill-height: var(--musify-search-filter-height);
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
		height: var(--musify-search-filters-height);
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
	.end-marker {
		height: 1px;
	}

	@container application (max-width: 1024px) {
		.search-page {
			padding: var(--musify-spacing-medium) var(--musify-spacing-extra-small)
				var(--musify-spacing-large);
		}
		.content {
			--musify-search-overview-margin-block-start: calc(0px - var(--musify-spacing-extra-small));
		}
		.filters {
			--musify-genre-pill-neutral-padding-right: var(--musify-spacing-compact);
			height: auto;
			min-height: 0;
			align-content: flex-start;
			flex-wrap: wrap;
			gap: var(--musify-spacing-extra-small) var(--musify-spacing-small);
		}
		.search-page[data-category='songs'] .filters {
			min-height: var(--musify-search-filters-min-height-songs-compact);
			--musify-genre-pill-height: var(--musify-search-filter-height-songs-compact);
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
