<script lang="ts">
	import { getContext } from 'svelte';
	import { page } from '$app/state';

	import { PLACEHOLDER_ADMIN_SONGS } from '#lib/data/placeholders';
	import { Streamed } from '#lib/utils/streamed.svelte.ts';
	import { AdminDeletion } from '#lib/admin/admin-deletion.svelte.ts';
	import { AdminList } from '#lib/admin/admin-list.svelte.ts';
	import AdminCompactRow from '#lib/components/admin/AdminCompactRow.svelte';
	import AdminDataTable from '#lib/components/admin/AdminDataTable.svelte';
	import AdminDeleteConfirmation from '#lib/components/admin/AdminDeleteConfirmation.svelte';
	import AdminFilterBar from '#lib/components/admin/AdminFilterBar.svelte';
	import AdminListContent from '#lib/components/admin/AdminListContent.svelte';
	import AdminSongEditor from '#lib/components/admin/AdminSongEditor.svelte';
	import AdminPage from '#lib/components/admin/AdminPage.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import AdminPrimaryCell from '#lib/components/admin/AdminPrimaryCell.svelte';
	import AdminRowActions from '#lib/components/admin/AdminRowActions.svelte';
	import AdminSearchField from '#lib/components/admin/AdminSearchField.svelte';
	import AdminUserPicker from '#lib/components/admin/AdminUserPicker.svelte';
	import Dropdown from '#lib/components/ui/Dropdown.svelte';
	import StatusBadge from '#lib/components/catalog/StatusBadge.svelte';
	import {
		describePublicationStatus,
		isAdminSong,
		isAdminSongPlayable,
		toAdminCoverSrc,
		toAdminPlaybackTrack
	} from '#lib/data/admin';
	import { genreDisplayName } from '#lib/data/genre-display';
	import { formatAddedDate, formatTrackDuration } from '#lib/data/tracks';
	import { GENRES } from '#lib/data/upload';
	import { PLAYBACK_CONTEXT, type PlaybackSession } from '#lib/player/session.svelte.ts';
	import type { AdminSong } from '#lib/types/admin';
	import { searchOptions } from '#lib/utils/search-options';
	import type { PageProps } from '#route-types/(app)/admin/songs';

	const COLUMNS = [
		{ id: 'song', label: 'Song' },
		{ id: 'owner', label: 'Owner' },
		{ id: 'genres', label: 'Genres' },
		{ id: 'status', label: 'Status' },
		{ id: 'added', label: 'Added' },
		{ id: 'duration', label: 'Duration' },
		{ id: 'action', label: 'Actions', hideLabel: true }
	];
	const ALL_GENRES_OPTION = { value: '', label: 'All genres' };
	const GENRE_EMPTY_MESSAGE = 'No genres match this search';
	const GENRE_OPTIONS = GENRES.map((genre) => ({ value: genre, label: genreDisplayName(genre) }));
	const STATUS_OPTIONS = [
		{ value: '', label: 'All statuses' },
		{ value: 'published', label: describePublicationStatus('published') },
		{ value: 'draft', label: describePublicationStatus('draft') }
	];
	let { data }: PageProps = $props();

	const playback = getContext<PlaybackSession>(PLAYBACK_CONTEXT);

	const list = new AdminList({
		readSearch: () => data.query.search,
		readFirstPage: () => data.songs,
		placeholderItems: PLACEHOLDER_ADMIN_SONGS,
		endpoint: '/api/admin/tracks',
		isItem: isAdminSong,
		readKey: (song) => song.id
	});

	// Changing a filter keeps the filter controls filled.
	const owners = new Streamed(
		() => data.owners,
		() => page.url.pathname
	);
	const genreChoices = new Streamed(
		() => data.genreOptions,
		() => page.url.pathname
	);

	let genreSearch = $state('');
	const genreOptions = $derived([
		ALL_GENRES_OPTION,
		...searchOptions(GENRE_OPTIONS, { text: genreSearch, emptyMessage: GENRE_EMPTY_MESSAGE })
	]);

	let editedSong = $state.raw<AdminSong | null>(null);

	const deletion = new AdminDeletion<AdminSong>({ kind: 'song', readId: (song) => song.id });

	function describePlayAction(song: AdminSong) {
		if (!isAdminSongPlayable(song)) {
			return null;
		}

		return {
			kind: 'button' as const,
			label: `Play ${song.title}`,
			onActivate: () => void playback.controller?.playQueue([toAdminPlaybackTrack(song)])
		};
	}

	function tone(song: AdminSong) {
		return song.status === 'published' ? 'ready' : 'pending';
	}
</script>

<svelte:head><title>Songs - Administration - Musify</title></svelte:head>

{#snippet cell(song: AdminSong, columnId: string)}
	{#if columnId === 'song'}
		<AdminPrimaryCell
			kind="song"
			coverSrc={toAdminCoverSrc('song', song.id)}
			name={song.title}
			action={describePlayAction(song)}
		/>
	{:else if columnId === 'owner'}
		{song.owner}
	{:else if columnId === 'genres'}
		{song.genres.map((genre) => genreDisplayName(genre)).join(', ')}
	{:else if columnId === 'status'}
		<StatusBadge label={describePublicationStatus(song.status)} tone={tone(song)} variant="plain" />
	{:else if columnId === 'added'}
		<time datetime={song.createdAt}>{formatAddedDate(song.createdAt)}</time>
	{:else if columnId === 'duration'}
		{formatTrackDuration(song.durationSeconds)}
	{:else}
		<AdminRowActions
			name={song.title}
			onEdit={() => (editedSong = song)}
			onDelete={() => deletion.open(song)}
		/>
	{/if}
{/snippet}

{#snippet compactRow(song: AdminSong)}
	<AdminCompactRow
		kind="song"
		coverSrc={toAdminCoverSrc('song', song.id)}
		name={song.title}
		action={describePlayAction(song)}
	>
		{#snippet meta()}
			<span class="authors"
				>{[song.owner, ...song.coAuthors.map(({ name }) => name)].join(', ')}</span
			>
			<span class="status-item">
				<StatusBadge
					label={describePublicationStatus(song.status)}
					tone={tone(song)}
					variant="plain"
				/>
			</span>
			<span>{formatTrackDuration(song.durationSeconds)}</span>
		{/snippet}

		{#snippet trailing()}
			<AdminRowActions
				name={song.title}
				onEdit={() => (editedSong = song)}
				onDelete={() => deletion.open(song)}
			/>
		{/snippet}
	</AdminCompactRow>
{/snippet}

<AdminPage>
	<PageHeader
		title="Songs"
		description="Review song metadata, publication and ownership across accounts."
		compactDescription="Review songs and their metadata."
	/>

	<AdminFilterBar>
		<AdminSearchField
			label="Search songs"
			placeholder="Search songs"
			bind:value={list.search.text}
		/>
		<AdminUserPicker
			label="Filter by owner"
			layout="filter"
			selection="multiple"
			selected={owners.value ?? []}
			placeholder="All owners"
			onChange={(users) => list.showFilteredPage({ owner: users.map((user) => user.id) })}
		/>
		<div class="filter">
			<Dropdown
				label="Filter by genre"
				variant="music"
				options={genreOptions}
				value={data.query.genre ?? ''}
				displayLabel={data.query.genre ? genreDisplayName(data.query.genre) : 'All genres'}
				search={{ label: 'Search genres', placeholder: 'Search genres' }}
				bind:searchText={genreSearch}
				onSelect={(genre) => list.showFilteredPage({ genre })}
			/>
		</div>
		<div class="filter">
			<Dropdown
				label="Filter by status"
				variant="music"
				options={STATUS_OPTIONS}
				value={data.query.status ?? ''}
				onSelect={(status) => list.showFilteredPage({ status })}
			/>
		</div>
	</AdminFilterBar>

	<AdminListContent {list} loadingLabel="Loading songs">
		<AdminDataTable
			rows={list.rows}
			label="Songs"
			layout="songs"
			columns={COLUMNS}
			rowId={(song) => song.id}
			{cell}
			{compactRow}
			emptyMessage="No songs match these filters."
		/>
	</AdminListContent>
</AdminPage>

{#if editedSong}
	<AdminSongEditor
		song={editedSong}
		genreOptions={genreChoices.value ?? []}
		viewerId={data.user?.sub ?? null}
		onSaved={(song) => list.pages.replaceItem(song)}
		onClose={() => (editedSong = null)}
	/>
{/if}

<AdminDeleteConfirmation
	{deletion}
	readName={(song) => song.title}
	onDeleted={(song) => list.pages.removeItem(song.id)}
/>

<style>
	.filter {
		--musify-admin-filter-width: 200px;
		flex: 0 1 var(--musify-admin-filter-width);
		min-width: 0;
	}

	@container application (max-width: 1024px) {
		.filter {
			flex: 1 1 0;
		}
	}

	.status-item {
		display: inline-flex;
		align-items: center;
	}
</style>
