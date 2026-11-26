<script lang="ts">
	import AdminCompactRow from '#lib/components/admin/AdminCompactRow.svelte';
	import AdminDataTable from '#lib/components/admin/AdminDataTable.svelte';
	import AdminEditDialog from '#lib/components/admin/AdminEditDialog.svelte';
	import AdminFilterBar from '#lib/components/admin/AdminFilterBar.svelte';
	import SwitchField from '#lib/components/ui/SwitchField.svelte';
	import AdminPage from '#lib/components/admin/AdminPage.svelte';
	import AdminCollectionSongs from '#lib/components/admin/AdminCollectionSongs.svelte';
	import AdminPageHeading from '#lib/components/admin/AdminPageHeading.svelte';
	import AdminPrimaryCell from '#lib/components/admin/AdminPrimaryCell.svelte';
	import AdminRowActions from '#lib/components/admin/AdminRowActions.svelte';
	import AdminSearchField from '#lib/components/admin/AdminSearchField.svelte';
	import AdminSelectInput from '#lib/components/admin/AdminSelectInput.svelte';
	import CoverField from '#lib/components/ui/CoverField.svelte';
	import { ObjectUrlPreview } from '#lib/utils/object-url-preview.svelte.ts';
	import TextField from '#lib/components/ui/TextField.svelte';
	import {
		describePlaylistVisibility,
		filterAdminPlaylists,
		formatSongCount,
		listAddableCollectionSongs
	} from '#lib/data/admin';
	import type { AdminPlaylist, AdminCollectionSong } from '#lib/types/admin';
	import type { PageProps } from '#route-types/(app)/admin/playlists';

	const COLUMNS = [
		{ id: 'playlist', label: 'Playlist', width: '36%' },
		{ id: 'owner', label: 'Owner', width: '27%' },
		{ id: 'songs', label: 'Songs', width: '10%' },
		{ id: 'visibility', label: 'Visibility', width: '17%' },
		{ id: 'action', label: 'Actions', width: 'auto', hideLabel: true }
	];

	let { data }: PageProps = $props();

	let query = $state('');
	let editedPlaylist = $state<AdminPlaylist | null>(null);
	let editedName = $state('');
	let editedDescription = $state('');
	let isEditedPublic = $state(true);
	let editedOwner = $state('');
	let editedSongs = $state<AdminCollectionSong[]>([]);
	const coverPreview = new ObjectUrlPreview();
	let changeReason = $state('');

	const playlists = $derived(filterAdminPlaylists(data.admin.playlists, query));
	const addableSongs = $derived(listAddableCollectionSongs(data.admin.songs, editedSongs));
	const ownerOptions = $derived(
		data.admin.users.map((user) => ({ value: user.name, label: user.name }))
	);

	function openEditor(playlist: AdminPlaylist) {
		coverPreview.release();
		editedPlaylist = playlist;
		editedName = playlist.name;
		editedDescription = playlist.description;
		isEditedPublic = playlist.visibility === 'public';
		editedOwner = playlist.owner;
		editedSongs = [...playlist.songs];
		changeReason = '';
	}

	function addSong(songId: string) {
		const song = addableSongs.find((candidate) => candidate.id === songId);
		if (song) {
			editedSongs = [...editedSongs, song];
		}
	}

	function removeSong(songId: string) {
		editedSongs = editedSongs.filter((song) => song.id !== songId);
	}

	function closeEditor() {
		coverPreview.release();
		editedPlaylist = null;
	}
</script>

<svelte:head><title>Playlists - Administration - Musify</title></svelte:head>

{#snippet cell(playlist: AdminPlaylist, columnId: string)}
	{#if columnId === 'playlist'}
		<AdminPrimaryCell kind="playlist" name={playlist.name} />
	{:else if columnId === 'owner'}
		{playlist.owner}
	{:else if columnId === 'songs'}
		{playlist.songCount}
	{:else if columnId === 'visibility'}
		{describePlaylistVisibility(playlist.visibility)}
	{:else}
		<AdminRowActions name={playlist.name} onEdit={() => openEditor(playlist)} />
	{/if}
{/snippet}

{#snippet compactRow(playlist: AdminPlaylist)}
	<AdminCompactRow kind="playlist" name={playlist.name}>
		{#snippet meta()}
			<span>{playlist.owner},</span>
			<span>{formatSongCount(playlist.songCount)},</span>
			<span>{describePlaylistVisibility(playlist.visibility)}</span>
		{/snippet}

		{#snippet trailing()}
			<AdminRowActions name={playlist.name} onEdit={() => openEditor(playlist)} />
		{/snippet}
	</AdminCompactRow>
{/snippet}

<AdminPage>
	<AdminPageHeading
		title="Playlists"
		description="Review community playlists and their visibility."
		compactDescription="Review playlists and their visibility."
	/>

	<AdminFilterBar>
		<AdminSearchField label="Search playlists" placeholder="Search playlists…" bind:value={query} />
	</AdminFilterBar>

	<AdminDataTable
		label="Playlists"
		columns={COLUMNS}
		rows={playlists}
		rowId={(playlist) => playlist.id}
		{cell}
		{compactRow}
		emptyMessage="No playlists match this search."
	/>
</AdminPage>

{#if editedPlaylist}
	<AdminEditDialog
		title="Edit playlist"
		reasonPlaceholder="Explain why this playlist needs to be updated…"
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
		<AdminSelectInput label="Owner" options={ownerOptions} bind:value={editedOwner} />
		<TextField label="Playlist name" bind:value={editedName} />
		<TextField
			label="Description"
			placeholder="Enter a description…"
			isMultiline
			bind:value={editedDescription}
		/>
		<SwitchField
			label="Public playlist"
			description="Public playlists are visible to everyone."
			bind:checked={isEditedPublic}
		/>
		<AdminCollectionSongs
			songs={editedSongs}
			{addableSongs}
			collectionLabel="playlist"
			onAdd={addSong}
			onRemove={removeSong}
		/>
	</AdminEditDialog>
{/if}
