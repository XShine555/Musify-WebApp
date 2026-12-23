<script lang="ts">
	import { PLACEHOLDER_ADMIN_ALBUMS } from '#lib/data/placeholders';
	import { AdminDeletion } from '#lib/admin/admin-deletion.svelte.ts';
	import { AdminList } from '#lib/admin/admin-list.svelte.ts';
	import AdminCompactRow from '#lib/components/admin/AdminCompactRow.svelte';
	import AdminDataTable from '#lib/components/admin/AdminDataTable.svelte';
	import AdminDeleteConfirmation from '#lib/components/admin/AdminDeleteConfirmation.svelte';
	import AdminFilterBar from '#lib/components/admin/AdminFilterBar.svelte';
	import AdminListContent from '#lib/components/admin/AdminListContent.svelte';
	import AdminAlbumEditor from '#lib/components/admin/AdminAlbumEditor.svelte';
	import AdminPage from '#lib/components/admin/AdminPage.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import AdminPrimaryCell from '#lib/components/admin/AdminPrimaryCell.svelte';
	import AdminRowActions from '#lib/components/admin/AdminRowActions.svelte';
	import AdminSearchField from '#lib/components/admin/AdminSearchField.svelte';
	import { isAdminAlbum, toAdminCoverSrc } from '#lib/data/admin';
	import { formatSongCount } from '#lib/data/tracks';
	import type { AdminAlbum } from '#lib/types/admin';
	import type { PageProps } from '#route-types/(app)/admin/albums';

	const COLUMNS = [
		{ id: 'album', label: 'Album', width: '42%' },
		{ id: 'owner', label: 'Owner', width: '40%' },
		{ id: 'songs', label: 'Songs', width: '8%' },
		{ id: 'action', label: 'Actions', width: 'auto', hideLabel: true }
	];

	let { data }: PageProps = $props();

	// Opens the album as any other listener would see it.
	function describeOpenAction(item: AdminAlbum) {
		return {
			kind: 'link' as const,
			label: `Open ${item.title}`,
			href: `/albums/${encodeURIComponent(item.id)}`
		};
	}

	const list = new AdminList({
		readSearch: () => data.query.search,
		readFirstPage: () => data.albums,
		placeholderItems: PLACEHOLDER_ADMIN_ALBUMS,
		endpoint: '/api/admin/albums',
		isItem: isAdminAlbum,
		readKey: (album) => album.id
	});

	let editedAlbum = $state.raw<AdminAlbum | null>(null);

	const deletion = new AdminDeletion<AdminAlbum>({ kind: 'album', readId: (album) => album.id });
</script>

<svelte:head><title>Albums - Administration - Musify</title></svelte:head>

{#snippet cell(album: AdminAlbum, columnId: string)}
	{#if columnId === 'album'}
		<AdminPrimaryCell
			kind="album"
			coverSrc={toAdminCoverSrc('album', album.id)}
			name={album.title}
			action={describeOpenAction(album)}
		/>
	{:else if columnId === 'owner'}
		{album.owner}
	{:else if columnId === 'songs'}
		{album.songCount}
	{:else}
		<AdminRowActions
			name={album.title}
			onEdit={() => (editedAlbum = album)}
			onDelete={() => deletion.open(album)}
		/>
	{/if}
{/snippet}

{#snippet compactRow(album: AdminAlbum)}
	<AdminCompactRow
		kind="album"
		coverSrc={toAdminCoverSrc('album', album.id)}
		name={album.title}
		action={describeOpenAction(album)}
	>
		{#snippet meta()}
			<span>{album.owner},</span>
			<span>{formatSongCount(album.songCount)}</span>
		{/snippet}

		{#snippet trailing()}
			<AdminRowActions
				name={album.title}
				onEdit={() => (editedAlbum = album)}
				onDelete={() => deletion.open(album)}
			/>
		{/snippet}
	</AdminCompactRow>
{/snippet}

<AdminPage>
	<PageHeader
		title="Albums"
		description="Review released albums and the songs they contain."
		compactDescription="Review albums and their songs."
	/>

	<AdminFilterBar>
		<AdminSearchField
			label="Search albums"
			placeholder="Search albums"
			bind:value={list.search.text}
		/>
	</AdminFilterBar>

	<AdminListContent {list} loadingLabel="Loading albums">
		<AdminDataTable
			rows={list.rows}
			label="Albums"
			columns={COLUMNS}
			rowId={(album) => album.id}
			{cell}
			{compactRow}
			emptyMessage="No albums match this search."
		/>
	</AdminListContent>
</AdminPage>

{#if editedAlbum}
	<AdminAlbumEditor
		album={editedAlbum}
		onSaved={(album) => list.pages.replaceItem(album)}
		onClose={() => (editedAlbum = null)}
	/>
{/if}

<AdminDeleteConfirmation
	{deletion}
	readName={(album) => album.title}
	onDeleted={(album) => list.pages.removeItem(album.id)}
/>
