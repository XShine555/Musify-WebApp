<script lang="ts">
	import { page } from '$app/state';

	import { PLACEHOLDER_ADMIN_PLAYLISTS } from '#lib/data/placeholders';
	import LoadingStatus from '#lib/components/ui/LoadingStatus.svelte';
	import LoadError from '#lib/components/ui/LoadError.svelte';
	import { AdminAction } from '#lib/admin/admin-action.svelte.ts';
	import { AdminDeletion } from '#lib/admin/admin-deletion.svelte.ts';
	import { AdminList } from '#lib/admin/admin-list.svelte.ts';
	import { saveAdminChange } from '#lib/admin/changes';
	import AdminCompactRow from '#lib/components/admin/AdminCompactRow.svelte';
	import AdminDataTable from '#lib/components/admin/AdminDataTable.svelte';
	import AdminDeleteConfirmation from '#lib/components/admin/AdminDeleteConfirmation.svelte';
	import AdminEditDialog from '#lib/components/admin/AdminEditDialog.svelte';
	import AdminFailureModal from '#lib/components/admin/AdminFailureModal.svelte';
	import AdminFilterBar from '#lib/components/admin/AdminFilterBar.svelte';
	import SwitchField from '#lib/components/ui/SwitchField.svelte';
	import AdminPage from '#lib/components/admin/AdminPage.svelte';
	import AdminCollectionSongs from '#lib/components/admin/AdminCollectionSongs.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import AdminPrimaryCell from '#lib/components/admin/AdminPrimaryCell.svelte';
	import AdminRowActions from '#lib/components/admin/AdminRowActions.svelte';
	import AdminSearchField from '#lib/components/admin/AdminSearchField.svelte';
	import AdminTagField from '#lib/components/admin/AdminTagField.svelte';
	import AdminUserPicker from '#lib/components/admin/AdminUserPicker.svelte';
	import CoverField from '#lib/components/ui/CoverField.svelte';
	import { ObjectUrlPreview } from '#lib/utils/object-url-preview.svelte.ts';
	import TextField from '#lib/components/ui/TextField.svelte';
	import {
		describePlaylistVisibility,
		formatSongCount,
		describeAdminCover,
		isAdminPlaylist
	} from '#lib/data/admin';
	import { coverSrcAtSize } from '#lib/data/artwork';
	import type { AdminPlaylist, AdminUserOption } from '#lib/types/admin';
	import InfiniteScrollTrigger from '#lib/components/ui/InfiniteScrollTrigger.svelte';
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

	// Opens the playlist as any other listener would see it.
	function describeOpenAction(item: AdminPlaylist) {
		return {
			kind: 'link' as const,
			label: `Open ${item.name}`,
			href: themeHref(`/playlists/${encodeURIComponent(item.id)}`, resolveTheme(page.url))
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

	let editedPlaylist = $state<AdminPlaylist | null>(null);
	let editedName = $state('');
	let editedDescription = $state('');
	let isEditedPublic = $state(true);
	let editedOwner = $state<AdminUserOption | null>(null);
	// The chosen file only previews: the admin contracts have no cover field, so it is never
	// saved. The object URL is released when the editor closes and when the page is destroyed.
	const coverPreview = new ObjectUrlPreview();
	let changeReason = $state('');
	let editedTrackIds = $state<string[] | null>(null);
	let removedCoAuthorIds = $state<string[]>([]);
	const coAuthorTags = $derived(
		(editedPlaylist?.coAuthors ?? [])
			.filter((coAuthor) => !removedCoAuthorIds.includes(coAuthor.userId))
			.map((coAuthor) => ({
				key: coAuthor.userId,
				label: coAuthor.name,
				onRemove: () => {
					removedCoAuthorIds = [...removedCoAuthorIds, coAuthor.userId];
				}
			}))
	);
	const saveAction = new AdminAction();

	const deletion = new AdminDeletion<AdminPlaylist>({
		kind: 'playlist',
		readId: (playlist) => playlist.id
	});

	function openEditor(playlist: AdminPlaylist) {
		coverPreview.release();
		editedPlaylist = playlist;
		editedName = playlist.name;
		editedDescription = playlist.description;
		isEditedPublic = playlist.visibility === 'public';
		editedOwner = { id: playlist.ownerUserId, name: playlist.owner };
		editedTrackIds = null;
		removedCoAuthorIds = [];
		changeReason = '';
	}

	function closeEditor() {
		coverPreview.release();
		editedPlaylist = null;
	}

	function saveEditedPlaylist() {
		const playlist = editedPlaylist;
		const owner = editedOwner;
		const trackIds = editedTrackIds;

		if (!playlist || !owner || !trackIds) {
			return;
		}

		const change = {
			ownerUserId: owner.id,
			name: editedName.trim(),
			description: editedDescription.trim() || null,
			visibility: isEditedPublic ? 'public' : 'private',
			trackIds,
			removedCoAuthorUserIds: removedCoAuthorIds,
			reason: changeReason.trim()
		};

		void saveAction.run(async () => {
			const changed = await saveAdminChange({
				resource: { kind: 'playlist', id: playlist.id },
				change,
				isItem: isAdminPlaylist
			});

			list.pages.replaceItem(changed);
			closeEditor();
		});
	}

	// Illustrative playlists have no API id, so they cannot be deleted.
	function describeDeleteAction(playlist: AdminPlaylist) {
		return data.isIllustrative ? null : () => deletion.open(playlist);
	}

	function deletePlaylist() {
		deletion.confirm({ onDeleted: (playlist) => list.pages.removeItem(playlist.id) });
	}
</script>

<svelte:head><title>Playlists - Administration - Musify</title></svelte:head>

{#snippet cell(playlist: AdminPlaylist, columnId: string)}
	{#if columnId === 'playlist'}
		<AdminPrimaryCell
			kind="playlist"
			coverSrc={describeAdminCover({
				kind: 'playlist',
				id: playlist.id,
				isIllustrative: data.isIllustrative
			})}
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
		<AdminRowActions
			name={playlist.name}
			onEdit={() => openEditor(playlist)}
			onDelete={describeDeleteAction(playlist)}
		/>
	{/if}
{/snippet}

{#snippet compactRow(playlist: AdminPlaylist)}
	<AdminCompactRow
		kind="playlist"
		coverSrc={describeAdminCover({
			kind: 'playlist',
			id: playlist.id,
			isIllustrative: data.isIllustrative
		})}
		name={playlist.name}
		action={describeOpenAction(playlist)}
	>
		{#snippet meta()}
			<span>{playlist.owner},</span>
			<span>{formatSongCount(playlist.songCount)},</span>
			<span>{describePlaylistVisibility(playlist.visibility)}</span>
		{/snippet}

		{#snippet trailing()}
			<AdminRowActions
				name={playlist.name}
				onEdit={() => openEditor(playlist)}
				onDelete={describeDeleteAction(playlist)}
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

	{#if list.firstPage.isPending}
		<LoadingStatus label="Loading playlists" />
	{/if}
	{#if list.firstPage.errorMessage}
		<LoadError message={list.firstPage.errorMessage} />
	{:else}
		<AdminDataTable
			label="Playlists"
			columns={COLUMNS}
			rows={list.rows}
			rowId={(playlist) => playlist.id}
			{cell}
			{compactRow}
			emptyMessage="No playlists match this search."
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

{#if editedPlaylist}
	<AdminEditDialog
		title="Edit playlist"
		reasonPlaceholder="Explain why this playlist needs to be updated…"
		saveUnavailableReason={data.isIllustrative ? 'Illustrative changes cannot be saved.' : null}
		isComplete={editedName.trim() !== '' && editedOwner !== null && editedTrackIds !== null}
		isSaving={saveAction.isBusy}
		bind:reason={changeReason}
		onSave={saveEditedPlaylist}
		onClose={closeEditor}
	>
		<CoverField
			label="Cover"
			src={coverPreview.url ??
				coverSrcAtSize(
					describeAdminCover({
						kind: 'playlist',
						id: editedPlaylist.id,
						isIllustrative: data.isIllustrative
					}),
					'medium'
				)}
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
		{#if editedPlaylist.coAuthors.length > 0}
			<!-- Co-authors taken off here are removed with the recorded reason when the change is saved. -->
			<AdminTagField
				label="Coauthors"
				tags={coAuthorTags}
				addLabel="Add coauthors"
				addUnavailableReason="Adding co-authors is not available to administrators."
				isDisabled={saveAction.isBusy}
			/>
		{/if}
		<TextField label="Playlist name" isDisabled={saveAction.isBusy} bind:value={editedName} />
		<TextField
			label="Description"
			placeholder="Enter a description…"
			isMultiline
			isDisabled={saveAction.isBusy}
			bind:value={editedDescription}
		/>
		<SwitchField
			label="Public playlist"
			description="Public playlists are visible to everyone."
			bind:checked={isEditedPublic}
		/>
		<AdminCollectionSongs
			collection={{ kind: 'playlist', id: editedPlaylist.id }}
			bind:trackIds={editedTrackIds}
		/>
	</AdminEditDialog>
{/if}

{#if deletion.target}
	<AdminDeleteConfirmation
		name={deletion.target.name}
		kind="playlist"
		isDeleting={deletion.action.isBusy}
		bind:reason={deletion.reason}
		onConfirm={deletePlaylist}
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
