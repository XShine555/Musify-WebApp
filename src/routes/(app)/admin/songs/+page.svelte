<script lang="ts">
	import { getContext, onDestroy } from 'svelte';
	import { page } from '$app/state';

	import { PLACEHOLDER_ADMIN_SONGS } from '#lib/data/placeholders';
	import LoadingStatus from '#lib/components/ui/LoadingStatus.svelte';
	import LoadError from '#lib/components/ui/LoadError.svelte';
	import { Streamed } from '#lib/utils/streamed.svelte.ts';
	import { AdminAction } from '#lib/admin/admin-action.svelte.ts';
	import { AdminDeletion } from '#lib/admin/admin-deletion.svelte.ts';
	import { AdminList } from '#lib/admin/admin-list.svelte.ts';
	import { saveAdminChange } from '#lib/admin/changes';
	import AdminCompactRow from '#lib/components/admin/AdminCompactRow.svelte';
	import AdminContributorPicker from '#lib/components/admin/AdminContributorPicker.svelte';
	import AdminDataTable from '#lib/components/admin/AdminDataTable.svelte';
	import AdminDeleteConfirmation from '#lib/components/admin/AdminDeleteConfirmation.svelte';
	import AdminEditDialog from '#lib/components/admin/AdminEditDialog.svelte';
	import AdminFailureModal from '#lib/components/admin/AdminFailureModal.svelte';
	import AdminFilterBar from '#lib/components/admin/AdminFilterBar.svelte';
	import AdminPage from '#lib/components/admin/AdminPage.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import AdminPrimaryCell from '#lib/components/admin/AdminPrimaryCell.svelte';
	import AdminRowActions from '#lib/components/admin/AdminRowActions.svelte';
	import AdminSearchField from '#lib/components/admin/AdminSearchField.svelte';
	import AdminTagField from '#lib/components/admin/AdminTagField.svelte';
	import GenreField from '#lib/components/catalog/GenreField.svelte';
	import AdminUserPicker from '#lib/components/admin/AdminUserPicker.svelte';
	import Dropdown from '#lib/components/ui/Dropdown.svelte';
	import TextField from '#lib/components/ui/TextField.svelte';
	import StatusBadge from '#lib/components/catalog/StatusBadge.svelte';
	import CoverField from '#lib/components/ui/CoverField.svelte';
	import SwitchField from '#lib/components/ui/SwitchField.svelte';
	import { ObjectUrlPreview } from '#lib/utils/object-url-preview.svelte.ts';
	import InfiniteScrollTrigger from '#lib/components/ui/InfiniteScrollTrigger.svelte';
	import {
		describePublicationStatus,
		isAdminSong,
		isAdminSongPlayable,
		describeAdminCover,
		toAdminPlaybackTrack
	} from '#lib/data/admin';
	import { coverSrcAtSize } from '#lib/data/artwork';
	import { genreDisplayName } from '#lib/data/genre-display';
	import { formatAddedDate, formatTrackDuration } from '#lib/data/tracks';
	import { GENRES, isGenre, type Genre } from '#lib/data/upload';
	import { PLAYBACK_CONTEXT, type PlaybackSession } from '#lib/player/session.svelte.ts';
	import { loadTrackCoauthorIds, syncTrackCoauthors } from '#lib/tracks/coauthors';
	import type { AdminSong, AdminUserOption } from '#lib/types/admin';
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

	const lifetime = new AbortController();

	onDestroy(() => {
		lifetime.abort();
	});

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

	let editedSong = $state<AdminSong | null>(null);
	let editedTitle = $state('');
	let editedOwner = $state<AdminUserOption | null>(null);
	let editedGenres = $state<Genre[]>([]);
	let removedCoAuthorIds = $state<string[]>([]);
	let invitedCoAuthors = $state<AdminUserOption[]>([]);
	const invitedCoAuthorIds = $derived(invitedCoAuthors.map(({ id }) => id));
	const contributorTags = $derived(describeContributorTags(editedSong));
	let isEditedExplicit = $state(false);
	// The chosen file only previews: the admin contracts have no cover field, so it is never
	// saved. The object URL is released when the editor closes and when the page is destroyed.
	const coverPreview = new ObjectUrlPreview();
	let changeReason = $state('');
	const saveAction = new AdminAction();

	const deletion = new AdminDeletion<AdminSong>({ kind: 'song', readId: (song) => song.id });

	function describePlayAction(song: AdminSong) {
		if (data.isIllustrative || !isAdminSongPlayable(song)) {
			return null;
		}

		return {
			kind: 'button' as const,
			label: `Play ${song.title}`,
			onActivate: () => void playback.controller?.playQueue([toAdminPlaybackTrack(song)])
		};
	}

	function openEditor(song: AdminSong) {
		coverPreview.release();
		editedSong = song;
		editedTitle = song.title;
		editedOwner = { id: song.ownerUserId, name: song.owner };
		editedGenres = song.genres.filter(isGenre);
		removedCoAuthorIds = [];
		invitedCoAuthors = [];
		isEditedExplicit = song.isExplicit;
		changeReason = '';
	}

	function closeEditor() {
		coverPreview.release();
		editedSong = null;
	}

	function saveEditedSong() {
		const song = editedSong;
		const owner = editedOwner;

		if (!song || !owner) {
			return;
		}

		const change = {
			ownerUserId: owner.id,
			title: editedTitle.trim(),
			genres: editedGenres,
			removedCoAuthorUserIds: removedCoAuthorIds,
			reason: changeReason.trim()
		};
		const invitedIds = invitedCoAuthorIds;
		let hasSavedSong = false;

		void saveAction.run(async () => {
			if (!hasSavedSong) {
				const changed = await saveAdminChange({
					resource: { kind: 'song', id: song.id },
					change,
					isItem: isAdminSong
				});

				list.pages.replaceItem(changed);
				editedSong = changed;
				removedCoAuthorIds = [];
				hasSavedSong = true;
			}

			if (invitedIds.length) {
				const signal = lifetime.signal;
				const existingIds = await loadTrackCoauthorIds(song.id, signal);
				await syncTrackCoauthors({
					request: fetch,
					trackId: song.id,
					changes: {
						invitedUserIds: invitedIds.filter((id) => !existingIds.includes(id)),
						removedUserIds: []
					},
					signal
				});
			}

			closeEditor();
		});
	}

	function describeContributorTags(song: AdminSong | null) {
		if (!song) {
			return [];
		}

		return [
			...song.coAuthors
				.filter((coAuthor) => !removedCoAuthorIds.includes(coAuthor.userId))
				.map((coAuthor) => ({
					key: coAuthor.userId,
					label: coAuthor.name,
					onRemove: () => {
						removedCoAuthorIds = [...removedCoAuthorIds, coAuthor.userId];
					}
				})),
			...invitedCoAuthors.map(({ id, name }) => ({
				key: id,
				label: name,
				onRemove: () => {
					invitedCoAuthors = invitedCoAuthors.filter((user) => user.id !== id);
				}
			}))
		];
	}

	function selectContributor(user: AdminUserOption) {
		if (removedCoAuthorIds.includes(user.id)) {
			removedCoAuthorIds = removedCoAuthorIds.filter((removedId) => removedId !== user.id);

			return;
		}

		invitedCoAuthors = [...invitedCoAuthors, user];
	}

	// Illustrative songs have no API id, so they cannot be deleted.
	function describeDeleteAction(song: AdminSong) {
		return data.isIllustrative ? null : () => deletion.open(song);
	}

	function deleteSong() {
		deletion.confirm({ onDeleted: (song) => list.pages.removeItem(song.id) });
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
			coverSrc={describeAdminCover({
				kind: 'song',
				id: song.id,
				isIllustrative: data.isIllustrative
			})}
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
			onEdit={() => openEditor(song)}
			onDelete={describeDeleteAction(song)}
		/>
	{/if}
{/snippet}

{#snippet compactRow(song: AdminSong)}
	<AdminCompactRow
		kind="song"
		coverSrc={describeAdminCover({
			kind: 'song',
			id: song.id,
			isIllustrative: data.isIllustrative
		})}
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
				onEdit={() => openEditor(song)}
				onDelete={describeDeleteAction(song)}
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

	{#if list.firstPage.isPending}
		<LoadingStatus label="Loading songs" />
	{/if}
	{#if list.firstPage.errorMessage}
		<LoadError message={list.firstPage.errorMessage} />
	{:else}
		<AdminDataTable
			label="Songs"
			layout="songs"
			columns={COLUMNS}
			rows={list.rows}
			rowId={(song) => song.id}
			{cell}
			{compactRow}
			emptyMessage="No songs match these filters."
		/>
	{/if}
	<InfiniteScrollTrigger
		hasMore={list.pages.hasMore}
		isLoading={list.pages.isLoading}
		hasError={list.pages.hasError}
		onLoadMore={() => void list.pages.loadMore()}
		onRetry={() => void list.pages.retry()}
	/>
</AdminPage>

{#if editedSong}
	{@const song = editedSong}
	<AdminEditDialog
		title="Edit song"
		reasonPlaceholder="Explain why this song needs to be updated…"
		saveUnavailableReason={data.isIllustrative ? 'Illustrative changes cannot be saved.' : null}
		isComplete={editedTitle.trim() !== '' && editedOwner !== null && editedGenres.length > 0}
		isSaving={saveAction.isBusy}
		bind:reason={changeReason}
		onSave={saveEditedSong}
		onClose={closeEditor}
	>
		<CoverField
			label="Cover"
			src={coverPreview.url ??
				coverSrcAtSize(
					describeAdminCover({
						kind: 'song',
						id: song.id,
						isIllustrative: data.isIllustrative
					}),
					'medium'
				)}
			accept="image/jpeg,image/png,image/webp"
			onSelect={(file) => coverPreview.show(file)}
		/>
		<TextField label="Title" isDisabled={saveAction.isBusy} bind:value={editedTitle} />
		<AdminUserPicker
			label="Author"
			layout="field"
			selection="single"
			selected={editedOwner}
			onSelect={(user) => (editedOwner = user)}
		/>
		<AdminTagField label="Coauthors" tags={contributorTags} isDisabled={saveAction.isBusy}>
			{#snippet control()}
				<AdminContributorPicker
					{song}
					viewerId={data.user?.sub ?? null}
					removedIds={removedCoAuthorIds}
					invitedIds={invitedCoAuthorIds}
					isIllustrative={data.isIllustrative}
					isDisabled={saveAction.isBusy}
					onSelect={selectContributor}
				/>
			{/snippet}
		</AdminTagField>
		<GenreField
			label="Genres"
			selected={editedGenres}
			options={genreChoices.value ?? []}
			isDisabled={saveAction.isBusy}
			onChange={(genres) => (editedGenres = genres)}
		/>
		<SwitchField
			label="Explicit content"
			description="Mark the song when it contains explicit language or content."
			bind:checked={isEditedExplicit}
		/>
	</AdminEditDialog>
{/if}

{#if deletion.target}
	<AdminDeleteConfirmation
		name={deletion.target.title}
		kind="song"
		isDeleting={deletion.action.isBusy}
		bind:reason={deletion.reason}
		onConfirm={deleteSong}
		onClose={() => deletion.close()}
	/>
{/if}

{#if saveAction.hasFailed}
	<AdminFailureModal
		isRetrying={saveAction.isBusy}
		onDismiss={() => saveAction.dismissFailure()}
		onRetry={() => void saveAction.retry()}
	/>
{/if}

{#if deletion.action.hasFailed}
	<AdminFailureModal
		isRetrying={deletion.action.isBusy}
		onDismiss={() => deletion.action.dismissFailure()}
		onRetry={() => void deletion.action.retry()}
	/>
{/if}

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
