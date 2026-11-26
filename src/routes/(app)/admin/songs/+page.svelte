<script lang="ts">
	import AdminCompactRow from '#lib/components/admin/AdminCompactRow.svelte';
	import AdminDataTable from '#lib/components/admin/AdminDataTable.svelte';
	import AdminEditDialog from '#lib/components/admin/AdminEditDialog.svelte';
	import AdminFilterBar from '#lib/components/admin/AdminFilterBar.svelte';
	import AdminPage from '#lib/components/admin/AdminPage.svelte';
	import AdminPageHeading from '#lib/components/admin/AdminPageHeading.svelte';
	import AdminPrimaryCell from '#lib/components/admin/AdminPrimaryCell.svelte';
	import AdminRowActions from '#lib/components/admin/AdminRowActions.svelte';
	import AdminSearchField from '#lib/components/admin/AdminSearchField.svelte';
	import AdminTagField from '#lib/components/admin/AdminTagField.svelte';
	import TextField from '#lib/components/ui/TextField.svelte';
	import StatusBadge from '#lib/components/catalog/StatusBadge.svelte';
	import CoverField from '#lib/components/ui/CoverField.svelte';
	import SwitchField from '#lib/components/ui/SwitchField.svelte';
	import { ObjectUrlPreview } from '#lib/utils/object-url-preview.svelte.ts';
	import Dropdown from '#lib/components/ui/Dropdown.svelte';
	import {
		describePublicationStatus,
		filterAdminSongs,
		listSongOwners,
		type AdminSongFilters
	} from '#lib/data/admin';
	import { genreDisplayName } from '#lib/data/genre-display';
	import { formatAddedDate, formatTrackDuration } from '#lib/data/tracks';
	import type { AdminSong } from '#lib/types/admin';
	import type { PageProps } from '#route-types/(app)/admin/songs';

	const COLUMNS = [
		{ id: 'song', label: 'Song', width: '22%' },
		{ id: 'owner', label: 'Owner', width: '16%' },
		{ id: 'genres', label: 'Genres', width: '17%' },
		{ id: 'status', label: 'Status', width: '13%' },
		{ id: 'added', label: 'Added', width: '12%' },
		{ id: 'duration', label: 'Duration', width: '10%' },
		{ id: 'action', label: 'Actions', width: 'auto', hideLabel: true }
	];
	const STATUS_OPTIONS = [
		{ value: 'published', label: 'Published' },
		{ value: 'draft', label: 'Draft' }
	];

	let { data }: PageProps = $props();

	let query = $state('');
	let owner = $state('');
	let status = $state('');
	let editedSong = $state<AdminSong | null>(null);
	let editedTitle = $state('');
	let isEditedExplicit = $state(false);
	const coverPreview = new ObjectUrlPreview();
	let changeReason = $state('');

	const ownerOptions = $derived([
		{ value: '', label: 'All owners' },
		...listSongOwners(data.admin.songs).map((name) => ({ value: name, label: name }))
	]);
	const statusFilterOptions = [{ value: '', label: 'All statuses' }, ...STATUS_OPTIONS];
	const songs = $derived(
		filterAdminSongs(data.admin.songs, {
			query,
			owner,
			status: parseStatusFilter(status)
		})
	);

	function parseStatusFilter(value: string): AdminSongFilters['status'] {
		return value === 'published' || value === 'draft' ? value : '';
	}

	function openEditor(song: AdminSong) {
		coverPreview.release();
		editedSong = song;
		editedTitle = song.title;
		isEditedExplicit = song.isExplicit;
		changeReason = '';
	}

	function closeEditor() {
		coverPreview.release();
		editedSong = null;
	}

	function tone(song: AdminSong) {
		return song.status === 'published' ? 'ready' : 'pending';
	}
</script>

<svelte:head><title>Songs - Administration - Musify</title></svelte:head>

{#snippet cell(song: AdminSong, columnId: string)}
	{#if columnId === 'song'}
		<AdminPrimaryCell kind="song" name={song.title} />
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
		<AdminRowActions name={song.title} onEdit={() => openEditor(song)} />
	{/if}
{/snippet}

{#snippet compactRow(song: AdminSong)}
	<AdminCompactRow kind="song" name={song.title}>
		{#snippet meta()}
			<span>{song.owner},</span>
			<span class="status-item">
				<StatusBadge
					label={describePublicationStatus(song.status)}
					tone={tone(song)}
					variant="plain"
				/>,
			</span>
			<span>{formatTrackDuration(song.durationSeconds)}</span>
		{/snippet}

		{#snippet trailing()}
			<AdminRowActions name={song.title} onEdit={() => openEditor(song)} />
		{/snippet}
	</AdminCompactRow>
{/snippet}

<AdminPage>
	<AdminPageHeading
		title="Songs"
		description="Review song metadata, publication and ownership across accounts."
		compactDescription="Review songs and their metadata."
	/>

	<AdminFilterBar>
		<AdminSearchField label="Search songs" placeholder="Search songs…" bind:value={query} />
		<div class="selects">
			<Dropdown label="Filter by owner" variant="music" options={ownerOptions} bind:value={owner} />
			<Dropdown
				label="Filter by status"
				variant="music"
				options={statusFilterOptions}
				bind:value={status}
			/>
		</div>
	</AdminFilterBar>

	<AdminDataTable
		label="Songs"
		columns={COLUMNS}
		rows={songs}
		rowId={(song) => song.id}
		{cell}
		{compactRow}
		emptyMessage="No songs match these filters."
	/>
</AdminPage>

{#if editedSong}
	<AdminEditDialog
		title="Edit song"
		ownerLine={`Original uploader, ${editedSong.owner}`}
		reasonPlaceholder="Explain why this song needs to be updated…"
		saveUnavailableReason="Illustrative changes cannot be saved."
		bind:reason={changeReason}
		onClose={closeEditor}
	>
		<CoverField
			label="Cover"
			src={coverPreview.url}
			accept="image/jpeg,image/png,image/webp"
			onSelect={(file) => coverPreview.show(file)}
		/>
		<TextField label="Title" bind:value={editedTitle} />
		<AdminTagField
			label="Artist / Contributors"
			tags={editedSong.contributors}
			addLabel="Add contributor"
			addUnavailableReason="Contributor editing is not available yet."
		/>
		<AdminTagField
			label="Genres"
			tags={editedSong.genres}
			addLabel="Add genre"
			addUnavailableReason="Genre editing is not available yet."
		/>
		<SwitchField
			label="Explicit content"
			description="Mark the song when it contains explicit language or content."
			bind:checked={isEditedExplicit}
		/>
	</AdminEditDialog>
{/if}

<style>
	.selects {
		display: grid;
		grid-template-columns: repeat(2, 200px);
		gap: var(--musify-spacing-small);
	}

	.status-item {
		display: inline-flex;
		align-items: center;
	}

	@container application (max-width: 1024px) {
		.selects {
			flex: 1 1 100%;
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
</style>
