<script lang="ts">
	import AdminCollectionSongs from '#lib/components/admin/AdminCollectionSongs.svelte';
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
	import CoverField from '#lib/components/ui/CoverField.svelte';
	import TextField from '#lib/components/ui/TextField.svelte';
	import { filterAdminAlbums, formatSongCount, listAddableCollectionSongs } from '#lib/data/admin';
	import { ObjectUrlPreview } from '#lib/utils/object-url-preview.svelte.ts';
	import type { AdminAlbum, AdminCollectionSong } from '#lib/types/admin';
	import type { PageProps } from '#route-types/(app)/admin/albums';

	const COLUMNS = [
		{ id: 'album', label: 'Album', width: '42%' },
		{ id: 'owner', label: 'Owner', width: '40%' },
		{ id: 'songs', label: 'Songs', width: '8%' },
		{ id: 'action', label: 'Actions', width: 'auto', hideLabel: true }
	];

	let { data }: PageProps = $props();

	let query = $state('');
	let editedAlbum = $state<AdminAlbum | null>(null);
	let editedTitle = $state('');
	let editedDescription = $state('');
	let editedSongs = $state<AdminCollectionSong[]>([]);
	let changeReason = $state('');
	const coverPreview = new ObjectUrlPreview();

	const albums = $derived(filterAdminAlbums(data.admin.albums, query));
	const addableSongs = $derived(listAddableCollectionSongs(data.admin.songs, editedSongs));

	function openEditor(album: AdminAlbum) {
		coverPreview.release();
		editedAlbum = album;
		editedTitle = album.title;
		editedDescription = album.description;
		editedSongs = [...album.songs];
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
		editedAlbum = null;
	}
</script>

<svelte:head><title>Albums - Administration - Musify</title></svelte:head>

{#snippet cell(album: AdminAlbum, columnId: string)}
	{#if columnId === 'album'}
		<AdminPrimaryCell kind="album" name={album.title} />
	{:else if columnId === 'owner'}
		{album.owner}
	{:else if columnId === 'songs'}
		{album.songCount}
	{:else}
		<AdminRowActions name={album.title} onEdit={() => openEditor(album)} />
	{/if}
{/snippet}

{#snippet compactRow(album: AdminAlbum)}
	<AdminCompactRow kind="album" name={album.title}>
		{#snippet meta()}
			<span>{album.owner},</span>
			<span>{formatSongCount(album.songCount)}</span>
		{/snippet}

		{#snippet trailing()}
			<AdminRowActions name={album.title} onEdit={() => openEditor(album)} />
		{/snippet}
	</AdminCompactRow>
{/snippet}

<AdminPage>
	<AdminPageHeading
		title="Albums"
		description="Review released albums and the songs they contain."
		compactDescription="Review albums and their songs."
	/>

	<AdminFilterBar>
		<AdminSearchField label="Search albums" placeholder="Search albums…" bind:value={query} />
	</AdminFilterBar>

	<AdminDataTable
		label="Albums"
		columns={COLUMNS}
		rows={albums}
		rowId={(album) => album.id}
		{cell}
		{compactRow}
		emptyMessage="No albums match this search."
	/>
</AdminPage>

{#if editedAlbum}
	<AdminEditDialog
		title="Edit album"
		reasonPlaceholder="Explain why this album needs to be updated…"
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
			tags={editedAlbum.contributors}
			addLabel="Add contributor"
			addUnavailableReason="Contributor editing is not available yet."
		/>
		<TextField
			label="Description"
			placeholder="Enter a description…"
			isMultiline
			bind:value={editedDescription}
		/>
		<AdminCollectionSongs
			songs={editedSongs}
			{addableSongs}
			collectionLabel="album"
			onAdd={addSong}
			onRemove={removeSong}
		/>
	</AdminEditDialog>
{/if}
