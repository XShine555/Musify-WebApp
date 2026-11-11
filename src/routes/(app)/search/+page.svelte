<script lang="ts">
	import { getContext } from 'svelte';

	import { page } from '$app/state';
	import searchIcon from '@iconify-icons/material-symbols/search';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import GenrePill from '#lib/components/music/GenrePill.svelte';
	import SearchOverview from '#lib/components/music/SearchOverview.svelte';
	import SongResults from '#lib/components/music/SongResults.svelte';
	import UserResults from '#lib/components/music/UserResults.svelte';
	import { parseSearchPage, parseSearchUserPage, type SearchUser } from '#lib/data/search';
	import { genreDisplayName } from '#lib/data/genre-display';
	import { PLAYBACK_CONTEXT, type PlaybackSession } from '#lib/player/session.svelte.ts';
	import { resolveTheme, themeHref } from '#lib/theme/navigation';
	import type { CatalogTrack } from '#lib/types/music';
	import type { PageProps } from '#route-types/(app)/search';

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
			return data.search.query ? `Results for “${data.search.query}”` : '';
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
		const parameters = new URLSearchParams({ query: data.search.query, category });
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

		if (data.isIllustrative || isLoading || !hasNextPage || hasLoadError) {
			return;
		}

		const request = new AbortController();
		pendingRequest = request;
		isLoading = true;
		const query = data.search.query;
		const requestedPage = nextPage;

		try {
			const parameters = new URLSearchParams({ query, page: String(requestedPage) });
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
				tracks = [...tracks, ...result.tracks];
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

	async function loadNextUserSearchPage() {
		if (data.isIllustrative || isLoading || !hasNextUserPage || hasLoadError) {
			return;
		}

		const request = new AbortController();
		pendingRequest = request;
		isLoading = true;
		const query = data.search.query;
		const requestedPage = nextUserPage;

		try {
			const parameters = new URLSearchParams({ query, page: String(requestedPage) });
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

	function selectTrack(trackId: string) {
		if (data.isIllustrative) {
			return;
		}
		const playableTracks = tracks.filter((track) => track.playbackAvailable !== false);
		const index = playableTracks.findIndex((track) => track.id === trackId);
		if (index < 0) {
			return;
		}
		playback.library?.cancelPlaylist();

		void playback.controller?.playQueue(playableTracks, index);
	}
</script>

<svelte:head><title>Search - Musify</title></svelte:head>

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
						<a class="filter" href={categoryHref(filter.category)}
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
					onSelect={selectTrack}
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
	</div>
</div>

<style>
	.search-page {
		--musify-scrollbar-top-inset: 0px;
		margin-top: var(--musify-page-top-inset);
		box-sizing: border-box;
		height: calc(100% - var(--musify-page-top-inset));
		overflow: auto;
		padding: 0 38px 13px;
		overscroll-behavior: contain;
	}
	.content {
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
		height: 60px;
	}
	h2,
	p {
		margin: 0;
	}
	h2 {
		font-size: var(--musify-font-size-page-title);
		font-weight: 600;
		line-height: var(--musify-line-height-page-title);
	}
	p {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
	}
	.filters {
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-small);
		height: 44px;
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
	.filters :global(.genre-pill[data-variant='neutral']) {
		box-sizing: border-box;
		height: 32px;
		padding: 6px 10px 6px 12px;
		background: var(--musify-control-background, var(--musify-color-bg-surface));
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-small);
		font-weight: 500;
		line-height: var(--musify-line-height-large);
	}
	.filter.active :global(.genre-pill[data-variant='neutral']) {
		background: var(--musify-color-bg-raised);
		color: var(--musify-color-text-primary);
	}
	.filters button:disabled {
		cursor: default;
	}
	.results {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-medium);
	}
	.results.song-list :global(.songs) {
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 389px), 1fr));
	}
	.results.song-list :global(.empty-cover .icon) {
		display: none;
	}
	.results.song-list :global(.empty-cover) {
		border-radius: var(--musify-radius-small);
	}
	.end-marker {
		height: 1px;
	}

	@container application (max-width: 1024px) {
		.search-page {
			padding: var(--musify-spacing-medium) var(--musify-spacing-large) var(--musify-spacing-large);
		}
		.content > .filters + :global(.overview) {
			margin-block-start: calc(0px - var(--musify-spacing-extra-small));
		}
		.filters {
			height: auto;
			min-height: 0;
			align-content: flex-start;
			flex-wrap: wrap;
			gap: var(--musify-spacing-extra-small) var(--musify-spacing-small);
		}
		.filters :global(.genre-pill[data-variant='neutral']) {
			padding-right: var(--musify-spacing-compact);
		}
		.search-page[data-category='songs'] .filters {
			min-height: 84px;
		}
		.search-page[data-category='songs'] .filters :global(.genre-pill[data-variant='neutral']) {
			height: 38px;
		}
		.content.empty-results {
			gap: var(--musify-spacing-large);
		}
		.content.empty-results :global(.empty-state) {
			height: 304px;
		}
		.results.song-list :global(.songs) {
			grid-template-columns: minmax(0, 1fr);
		}
		.results.song-list :global(button) {
			height: 88px;
		}
		.results.song-list :global(.cover) {
			flex-basis: 64px;
			width: 64px;
			height: 64px;
		}
	}
</style>
