<script lang="ts">
	import { tick } from 'svelte';
	import Icon from '@iconify/svelte';
	import closeIcon from '@iconify-icons/material-symbols/close-rounded';
	import searchIcon from '@iconify-icons/material-symbols/search';

	import { fetchAdminCollectionSongs } from '#lib/admin/collections.ts';
	import Dropdown from '#lib/components/ui/Dropdown.svelte';
	import EmptyCover from '#lib/components/ui/EmptyCover.svelte';
	import SearchField from '#lib/components/ui/SearchField.svelte';
	import {
		isAdminSong,
		listAddableCollectionSongs,
		toAdminCollectionCandidate
	} from '#lib/data/admin';
	import { formatTrackDuration } from '#lib/data/tracks';
	import type { AdminCollectionKind, AdminCollectionSong } from '#lib/types/admin';
	import { parseItemPage } from '#lib/utils/infinite-pages.svelte.ts';

	type Props = {
		collection: { kind: AdminCollectionKind; id: string };
		/** Ids of the songs in their order, or `null` while they load or after they failed. */
		trackIds?: string[] | null;
	};

	type LoadState = 'loading' | 'ready' | 'failed';

	const SEARCH_DELAY_MS = 300;
	const STATUS_OPTION_VALUE = 'song-search-status';

	let { collection, trackIds = $bindable(null) }: Props = $props();

	const headingId = $props.id();
	let songs = $state<AdminCollectionSong[]>([]);
	let songsState = $state<LoadState>('loading');
	let songFilter = $state('');
	let listElement = $state<HTMLUListElement>();
	let candidateSearch = $state('');
	let candidates = $state<AdminCollectionSong[]>([]);
	let candidatesState = $state<LoadState>('loading');

	const visibleSongs = $derived(filterByTitle(songs, songFilter));
	const addableSongs = $derived(listAddableCollectionSongs(candidates, songs));
	// Results of a previous search stay hidden until the current one answers.
	const addOptions = $derived(
		candidatesState === 'ready' && addableSongs.length
			? addableSongs.map((song) => ({ value: song.id, label: `${song.title}, ${song.artist}` }))
			: [{ value: STATUS_OPTION_VALUE, label: describeAddStatus(), disabled: true }]
	);

	// The collection songs load only when its editor opens, never with the list page.
	$effect(() => {
		const request = new AbortController();

		songsState = 'loading';
		trackIds = null;
		void fetchAdminCollectionSongs(collection, request.signal).then(
			(loaded) => {
				songsState = 'ready';
				showSongs(loaded);
			},
			() => {
				if (!request.signal.aborted) {
					songsState = 'failed';
				}
			}
		);

		return () => request.abort();
	});

	$effect(() => {
		const search = candidateSearch.trim();
		const request = new AbortController();
		candidatesState = 'loading';
		const timer = setTimeout(() => {
			void fetchCandidates(search, request.signal).then(
				(loaded) => {
					candidates = loaded;
					candidatesState = 'ready';
				},
				() => {
					if (!request.signal.aborted) {
						candidatesState = 'failed';
					}
				}
			);
		}, SEARCH_DELAY_MS);

		return () => {
			clearTimeout(timer);
			request.abort();
		};
	});

	// Offers the first page of matching catalog songs; searching narrows it down.
	async function fetchCandidates(search: string, signal: AbortSignal) {
		const response = await fetch(`/api/admin/tracks?${new URLSearchParams({ q: search })}`, {
			cache: 'no-store',
			signal
		});

		if (!response.ok) {
			throw new Error(`The songs could not be loaded (${response.status}).`);
		}

		return parseItemPage(await response.json(), isAdminSong).items.map(toAdminCollectionCandidate);
	}

	function describeAddStatus() {
		switch (candidatesState) {
			case 'loading':
				return 'Searching songs…';
			case 'failed':
				return 'Songs could not be loaded';
			case 'ready':
				return 'No songs to add';
		}
	}

	function filterByTitle(list: readonly AdminCollectionSong[], filter: string) {
		const text = filter.trim().toLowerCase();

		return list.filter((song) => song.title.toLowerCase().includes(text));
	}

	// Enter in a search field must not save the dialog around it.
	function preventSubmit(event: KeyboardEvent) {
		if (event.key === 'Enter') {
			event.preventDefault();
		}
	}

	function showSongs(changed: AdminCollectionSong[]) {
		songs = changed;
		trackIds = changed.map((song) => song.id);
	}

	async function addSong(songId: string) {
		const song = addableSongs.find((candidate) => candidate.id === songId);

		if (song && songsState === 'ready') {
			showSongs([...songs, song]);
			candidateSearch = '';
			// The new song goes last, so a filter must not hide it and the list scrolls down to it.
			songFilter = '';
			await tick();
			listElement?.scrollTo({ top: listElement.scrollHeight });
		}
	}

	function removeSong(songId: string) {
		showSongs(songs.filter((song) => song.id !== songId));
	}
</script>

<section class="songs" aria-labelledby={headingId}>
	<span id={headingId} class="label">
		{songsState === 'ready' ? `Songs, ${songs.length}` : 'Songs'}
	</span>

	{#if songsState === 'loading'}
		<p class="empty" role="status">Loading songs…</p>
	{:else if songsState === 'failed'}
		<p class="empty" role="alert">The songs of this {collection.kind} could not be loaded.</p>
	{:else if songs.length === 0}
		<p class="empty" role="status">This {collection.kind} has no songs.</p>
	{:else}
		<SearchField
			label={`Search songs in this ${collection.kind}`}
			placeholder={`Search songs in this ${collection.kind}`}
			icon={searchIcon}
			variant="music"
			onkeydown={preventSubmit}
			bind:value={songFilter}
		/>
		{#if visibleSongs.length === 0}
			<p class="empty" role="status">No songs match this search.</p>
		{/if}
		<ul bind:this={listElement}>
			{#each visibleSongs as song (song.id)}
				<li>
					<span class="cover"><EmptyCover type="song" /></span>
					<span class="text">
						<span class="title" title={song.title}>{song.title}</span>
						<span class="artist" title={song.artist}>{song.artist}</span>
					</span>
					<span class="duration">{formatTrackDuration(song.durationSeconds)}</span>
					<button
						type="button"
						aria-label={`Remove ${song.title} from the ${collection.kind}`}
						onclick={() => removeSong(song.id)}
					>
						<Icon icon={closeIcon} aria-hidden="true" />
					</button>
				</li>
			{/each}
		</ul>
	{/if}

	<Dropdown
		label="Add a song"
		variant="music"
		options={addOptions}
		displayLabel="Add a song"
		disabled={songsState !== 'ready'}
		search={{ label: 'Search songs to add', placeholder: 'Search songs to add' }}
		bind:searchText={candidateSearch}
		onSelect={addSong}
	/>
</section>

<style>
	.songs {
		--musify-control-background: var(--musify-color-bg-raised);
		--musify-admin-playlist-song-row-height: 56px;
		--musify-admin-playlist-song-cover-size: 40px;
		--musify-admin-playlist-songs-visible-rows: 4;
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
		min-width: 0;
	}

	.label {
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-label);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-heading-small);
	}

	ul {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
		max-height: calc(
			var(--musify-admin-playlist-songs-visible-rows) *
				var(--musify-admin-playlist-song-row-height) +
				(var(--musify-admin-playlist-songs-visible-rows) - 1) * var(--musify-spacing-extra-small)
		);
		margin: 0;
		padding: 0;
		overflow-y: auto;
		list-style: none;
	}

	li {
		box-sizing: border-box;
		display: flex;
		flex: 0 0 var(--musify-admin-playlist-song-row-height);
		align-items: center;
		gap: var(--musify-spacing-small);
		height: var(--musify-admin-playlist-song-row-height);
		padding: 0 var(--musify-spacing-small);
		border-radius: var(--musify-radius-medium);
		background: var(--musify-color-bg-raised);
	}

	li:hover {
		background: var(--musify-color-bg-hover);
	}

	.cover {
		flex: 0 0 var(--musify-admin-playlist-song-cover-size);
		width: var(--musify-admin-playlist-song-cover-size);
		height: var(--musify-admin-playlist-song-cover-size);
		overflow: hidden;
		border-radius: var(--musify-radius-small);
		background: var(--musify-color-bg-image-placeholder);
	}

	.text {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
	}

	.title,
	.artist {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.title {
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-small);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-large);
	}

	.artist {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-extra-small);
		line-height: var(--musify-line-height-heading-small);
	}

	.duration {
		flex-shrink: 0;
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-label);
		line-height: var(--musify-line-height-heading-small);
	}

	button {
		display: inline-grid;
		flex: 0 0 32px;
		place-items: center;
		width: 32px;
		height: 32px;
		padding: 0;
		border: 0;
		border-radius: var(--musify-radius-fully-rounded);
		background: transparent;
		color: var(--musify-color-icon-secondary);
		cursor: pointer;
		opacity: 0;
	}

	/* The button keeps its space so the duration does not shift when it appears. */
	li:hover button,
	li:is(:focus-visible, :has(:focus-visible)) button {
		opacity: 1;
	}

	@media (hover: none) {
		button {
			opacity: 1;
		}
	}

	button:hover {
		background: var(--musify-color-bg-on-raised);
	}

	button :global(svg) {
		width: 16px;
		height: 16px;
	}

	button:focus-visible {
		outline: var(--musify-focus-ring-width) solid var(--musify-color-accent-primary);
		outline-offset: var(--musify-focus-ring-offset);
	}

	.empty {
		margin: 0;
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
	}
</style>
