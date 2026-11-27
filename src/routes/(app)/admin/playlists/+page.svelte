<script lang="ts">
	import { page } from '$app/state';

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
	import AdminUserPicker from '#lib/components/admin/AdminUserPicker.svelte';
	import CoverField from '#lib/components/ui/CoverField.svelte';
	import { ObjectUrlPreview } from '#lib/utils/object-url-preview.svelte.ts';
	import TextField from '#lib/components/ui/TextField.svelte';
	import {
		describePlaylistVisibility,
		formatSongCount,
		isAdminPlaylist,
		toAdminCoverSrc
	} from '#lib/data/admin';
	import { coverSrcAtSize } from '#lib/data/artwork';
	import type { AdminPlaylist, AdminUserOption } from '#lib/types/admin';
	import InfiniteScrollTrigger from '#lib/components/ui/InfiniteScrollTrigger.svelte';
	import { fetchItemPage, InfinitePages } from '#lib/utils/infinite-pages.svelte.ts';
	import { showSearchParams } from '#lib/utils/search-params.ts';
	import { UrlSearchText } from '#lib/utils/url-search-text.svelte.ts';
	import { resolveTheme, themeHref } from '#lib/theme/navigation';
	import type { PageProps } from '#route-types/(app)/admin/playlists';

	const COLUMNS = [
		{ id: 'playlist', label: 'Playlist', width: '36%' },
		{ id: 'owner', label: 'Owner', width: '27%' },
		{ id: 'songs', label: 'Songs', width: '10%' },
		{ id: 'visibility', label: 'Visibility', width: '17%' },
		{ id: 'action', label: 'Actions', width: 'auto', hideLabel: true }
	];

	let { data }: PageProps = $props();

	// Illustrative ids never reach the API, so the preview keeps the placeholders.
	function describeCover(id: string) {
		return data.isIllustrative ? undefined : toAdminCoverSrc('playlist', id);
	}

	// Opens the playlist as any other listener would see it.
	function describeOpenAction(item: AdminPlaylist) {
		return {
			kind: 'link' as const,
			label: `Open ${item.name}`,
			href: themeHref(`/playlists/${encodeURIComponent(item.id)}`, resolveTheme(page.url))
		};
	}

	const search = new UrlSearchText({
		readSearch: () => data.query.search,
		submit: (text) => showPage({ q: text }, { replace: true })
	});

	const list = new InfinitePages({
		readFirstPage: () => data.playlists,
		fetchPage: (pageNumber, signal) =>
			fetchItemPage({
				url: page.url,
				endpoint: '/api/admin/playlists',
				pageNumber,
				signal,
				isItem: isAdminPlaylist
			}),
		readKey: (playlist) => playlist.id
	});

	let editedPlaylist = $state<AdminPlaylist | null>(null);
	let editedName = $state('');
	let editedDescription = $state('');
	let isEditedPublic = $state(true);
	let editedOwner = $state<AdminUserOption | null>(null);
	const coverPreview = new ObjectUrlPreview();
	let changeReason = $state('');

	function openEditor(playlist: AdminPlaylist) {
		coverPreview.release();
		editedPlaylist = playlist;
		editedName = playlist.name;
		editedDescription = playlist.description;
		isEditedPublic = playlist.visibility === 'public';
		editedOwner = { id: playlist.ownerUserId, name: playlist.owner };
		changeReason = '';
	}

	function showPage(changes: Record<string, string>, options = { replace: false }) {
		void showSearchParams(page.url, changes, options);
	}

	function closeEditor() {
		coverPreview.release();
		editedPlaylist = null;
	}
</script>

<svelte:head><title>Playlists - Administration - Musify</title></svelte:head>

{#snippet cell(playlist: AdminPlaylist, columnId: string)}
	{#if columnId === 'playlist'}
		<AdminPrimaryCell
			kind="playlist"
			coverSrc={describeCover(playlist.id)}
			name={playlist.name}
			action={describeOpenAction(playlist)}
		/>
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
	<AdminCompactRow
		kind="playlist"
		coverSrc={describeCover(playlist.id)}
		name={playlist.name}
		action={describeOpenAction(playlist)}
	>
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
		<AdminSearchField
			label="Search playlists"
			placeholder="Search playlists…"
			bind:value={search.text}
		/>
	</AdminFilterBar>

	<AdminDataTable
		label="Playlists"
		columns={COLUMNS}
		rows={list.items}
		rowId={(playlist) => playlist.id}
		{cell}
		{compactRow}
		emptyMessage="No playlists match this search."
	/>
	<InfiniteScrollTrigger
		hasMore={list.hasMore}
		isLoading={list.isLoading}
		hasError={list.hasError}
		onLoadMore={() => void list.loadMore()}
		onRetry={() => void list.retry()}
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
			src={coverPreview.url ?? coverSrcAtSize(describeCover(editedPlaylist.id), 'medium')}
			accept="image/jpeg,image/png,image/webp"
			onSelect={(file) => coverPreview.show(file)}
		/>
		<AdminUserPicker
			label="Owner"
			layout="field"
			selection="single"
			selected={editedOwner}
			onSelect={(user) => (editedOwner = user)}
		/>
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
		<AdminCollectionSongs collection={{ kind: 'playlist', id: editedPlaylist.id }} />
	</AdminEditDialog>
{/if}
