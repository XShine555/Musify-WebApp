<script lang="ts">
	import { PLACEHOLDER_ADMIN_PLAYLISTS } from '#lib/data/placeholders';
	import { AdminDeletion } from '#lib/admin/admin-deletion.svelte.ts';
	import { AdminList } from '#lib/admin/admin-list.svelte.ts';
	import AdminCompactRow from '#lib/components/admin/AdminCompactRow.svelte';
	import AdminDataTable from '#lib/components/admin/AdminDataTable.svelte';
	import AdminDeleteConfirmation from '#lib/components/admin/AdminDeleteConfirmation.svelte';
	import AdminFilterBar from '#lib/components/admin/AdminFilterBar.svelte';
	import AdminListContent from '#lib/components/admin/AdminListContent.svelte';
	import AdminPlaylistEditor from '#lib/components/admin/AdminPlaylistEditor.svelte';
	import AdminPage from '#lib/components/admin/AdminPage.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import AdminPrimaryCell from '#lib/components/admin/AdminPrimaryCell.svelte';
	import AdminRowActions from '#lib/components/admin/AdminRowActions.svelte';
	import AdminSearchField from '#lib/components/admin/AdminSearchField.svelte';
	import { describePlaylistVisibility, toAdminCoverSrc, isAdminPlaylist } from '#lib/data/admin';
	import { formatSongCount } from '#lib/data/tracks';
	import type { AdminPlaylist } from '#lib/types/admin';
	import type { PageProps } from '#route-types/(app)/admin/playlists';

	const COLUMNS = [
		{ id: 'playlist', label: 'Playlist', width: '36%' },
		{ id: 'owner', label: 'Owner', width: '27%' },
		{ id: 'songs', label: 'Songs', width: '10%' },
		{ id: 'visibility', label: 'Visibility', width: '17%' },
		{ id: 'action', label: 'Actions', width: 'auto', hideLabel: true }
	];

	let { data }: PageProps = $props();

	// Opens the playlist as any other listener would see it.
	function describeOpenAction(item: AdminPlaylist) {
		return {
			kind: 'link' as const,
			label: `Open ${item.name}`,
			href: `/playlists/${encodeURIComponent(item.id)}`
		};
	}

	const list = new AdminList({
		readSearch: () => data.query.search,
		readFirstPage: () => data.playlists,
		placeholderItems: PLACEHOLDER_ADMIN_PLAYLISTS,
		endpoint: '/api/admin/playlists',
		isItem: isAdminPlaylist,
		readKey: (playlist) => playlist.id
	});

	let editedPlaylist = $state.raw<AdminPlaylist | null>(null);

	/** Featuring a playlist takes the place of the one featured until now. */
	function showSavedPlaylist(saved: AdminPlaylist) {
		if (saved.isFeatured) {
			for (const playlist of list.pages.items) {
				if (playlist.isFeatured && playlist.id !== saved.id) {
					list.pages.replaceItem({ ...playlist, isFeatured: false });
				}
			}
		}

		list.pages.replaceItem(saved);
	}

	const deletion = new AdminDeletion<AdminPlaylist>({
		kind: 'playlist',
		readId: (playlist) => playlist.id
	});
</script>

<svelte:head><title>Playlists - Administration - Musify</title></svelte:head>

{#snippet cell(playlist: AdminPlaylist, columnId: string)}
	{#if columnId === 'playlist'}
		<AdminPrimaryCell
			kind="playlist"
			coverSrc={toAdminCoverSrc('playlist', playlist.id)}
			name={playlist.name}
			action={describeOpenAction(playlist)}
		/>
	{:else if columnId === 'owner'}
		{playlist.owner}
	{:else if columnId === 'songs'}
		{playlist.songCount}
	{:else if columnId === 'visibility'}
		{describePlaylistVisibility(playlist)}
	{:else}
		<AdminRowActions
			name={playlist.name}
			onEdit={() => (editedPlaylist = playlist)}
			onDelete={() => deletion.open(playlist)}
		/>
	{/if}
{/snippet}

{#snippet compactRow(playlist: AdminPlaylist)}
	<AdminCompactRow
		kind="playlist"
		coverSrc={toAdminCoverSrc('playlist', playlist.id)}
		name={playlist.name}
		action={describeOpenAction(playlist)}
	>
		{#snippet meta()}
			<span>{playlist.owner},</span>
			<span>{formatSongCount(playlist.songCount)},</span>
			<span>{describePlaylistVisibility(playlist)}</span>
		{/snippet}

		{#snippet trailing()}
			<AdminRowActions
				name={playlist.name}
				onEdit={() => (editedPlaylist = playlist)}
				onDelete={() => deletion.open(playlist)}
			/>
		{/snippet}
	</AdminCompactRow>
{/snippet}

<AdminPage>
	<PageHeader
		title="Playlists"
		description="Review community playlists and their visibility."
		compactDescription="Review playlists and their visibility."
	/>

	<AdminFilterBar>
		<AdminSearchField
			label="Search playlists"
			placeholder="Search playlists"
			bind:value={list.search.text}
		/>
	</AdminFilterBar>

	<AdminListContent {list} loadingLabel="Loading playlists">
		<AdminDataTable
			rows={list.rows}
			label="Playlists"
			columns={COLUMNS}
			rowId={(playlist) => playlist.id}
			{cell}
			{compactRow}
			emptyMessage="No playlists match this search."
		/>
	</AdminListContent>
</AdminPage>

{#if editedPlaylist}
	<AdminPlaylistEditor
		playlist={editedPlaylist}
		onSaved={showSavedPlaylist}
		onClose={() => (editedPlaylist = null)}
	/>
{/if}

<AdminDeleteConfirmation
	{deletion}
	readName={(playlist) => playlist.name}
	onDeleted={(playlist) => list.pages.removeItem(playlist.id)}
/>
