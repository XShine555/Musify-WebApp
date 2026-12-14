<script lang="ts">
	import { page } from '$app/state';

	import { PLACEHOLDER_ADMIN_ALBUMS } from '#lib/data/placeholders';
	import LoadingStatus from '#lib/components/ui/LoadingStatus.svelte';
	import LoadError from '#lib/components/ui/LoadError.svelte';
	import { AdminAction } from '#lib/admin/admin-action.svelte.ts';
	import { AdminDeletion } from '#lib/admin/admin-deletion.svelte.ts';
	import { AdminList } from '#lib/admin/admin-list.svelte.ts';
	import { saveAdminChange } from '#lib/admin/changes';
	import AdminCollectionSongs from '#lib/components/admin/AdminCollectionSongs.svelte';
	import AdminCompactRow from '#lib/components/admin/AdminCompactRow.svelte';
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
	import AdminUserPicker from '#lib/components/admin/AdminUserPicker.svelte';
	import CoverField from '#lib/components/ui/CoverField.svelte';
	import TextField from '#lib/components/ui/TextField.svelte';
	import { formatSongCount, isAdminAlbum, describeAdminCover } from '#lib/data/admin';
	import { coverSrcAtSize } from '#lib/data/artwork';
	import { ObjectUrlPreview } from '#lib/utils/object-url-preview.svelte.ts';
	import type { AdminAlbum, AdminUserOption } from '#lib/types/admin';
	import InfiniteScrollTrigger from '#lib/components/ui/InfiniteScrollTrigger.svelte';
	import { resolveTheme, themeHref } from '#lib/theme/navigation';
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
			href: themeHref(`/albums/${encodeURIComponent(item.id)}`, resolveTheme(page.url))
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

	let editedAlbum = $state<AdminAlbum | null>(null);
	let editedTitle = $state('');
	let editedOwner = $state<AdminUserOption | null>(null);
	let editedDescription = $state('');
	let changeReason = $state('');
	let editedTrackIds = $state<string[] | null>(null);
	// The chosen file only previews: the admin contracts have no cover field, so it is never
	// saved. The object URL is released when the editor closes and when the page is destroyed.
	const coverPreview = new ObjectUrlPreview();
	const saveAction = new AdminAction();

	const deletion = new AdminDeletion<AdminAlbum>({ kind: 'album', readId: (album) => album.id });

	function openEditor(album: AdminAlbum) {
		coverPreview.release();
		editedAlbum = album;
		editedTitle = album.title;
		editedOwner = { id: album.ownerUserId, name: album.owner };
		editedDescription = album.description;
		editedTrackIds = null;
		changeReason = '';
	}

	function closeEditor() {
		coverPreview.release();
		editedAlbum = null;
	}

	function saveEditedAlbum() {
		const album = editedAlbum;
		const owner = editedOwner;
		const trackIds = editedTrackIds;

		if (!album || !owner || !trackIds) {
			return;
		}

		// The release year has no field in the design, so the current one is kept.
		const change = {
			ownerUserId: owner.id,
			title: editedTitle.trim(),
			description: editedDescription.trim() || null,
			releaseYear: album.releaseYear,
			trackIds,
			reason: changeReason.trim()
		};

		void saveAction.run(async () => {
			const changed = await saveAdminChange({
				resource: { kind: 'album', id: album.id },
				change,
				isItem: isAdminAlbum
			});

			list.pages.replaceItem(changed);
			closeEditor();
		});
	}

	// Illustrative albums have no API id, so they cannot be deleted.
	function describeDeleteAction(album: AdminAlbum) {
		return data.isIllustrative ? null : () => deletion.open(album);
	}

	function deleteAlbum() {
		deletion.confirm({ onDeleted: (album) => list.pages.removeItem(album.id) });
	}
</script>

<svelte:head><title>Albums - Administration - Musify</title></svelte:head>

{#snippet cell(album: AdminAlbum, columnId: string)}
	{#if columnId === 'album'}
		<AdminPrimaryCell
			kind="album"
			coverSrc={describeAdminCover({
				kind: 'album',
				id: album.id,
				isIllustrative: data.isIllustrative
			})}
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
			onEdit={() => openEditor(album)}
			onDelete={describeDeleteAction(album)}
		/>
	{/if}
{/snippet}

{#snippet compactRow(album: AdminAlbum)}
	<AdminCompactRow
		kind="album"
		coverSrc={describeAdminCover({
			kind: 'album',
			id: album.id,
			isIllustrative: data.isIllustrative
		})}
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
				onEdit={() => openEditor(album)}
				onDelete={describeDeleteAction(album)}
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

	{#if list.firstPage.isPending}
		<LoadingStatus label="Loading albums" />
	{/if}
	{#if list.firstPage.errorMessage}
		<LoadError message={list.firstPage.errorMessage} />
	{:else}
		<AdminDataTable
			label="Albums"
			columns={COLUMNS}
			rows={list.rows}
			rowId={(album) => album.id}
			{cell}
			{compactRow}
			emptyMessage="No albums match this search."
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

{#if editedAlbum}
	<AdminEditDialog
		title="Edit album"
		reasonPlaceholder="Explain why this album needs to be updated…"
		saveUnavailableReason={data.isIllustrative ? 'Illustrative changes cannot be saved.' : null}
		isComplete={editedTitle.trim() !== '' && editedOwner !== null && editedTrackIds !== null}
		isSaving={saveAction.isBusy}
		bind:reason={changeReason}
		onSave={saveEditedAlbum}
		onClose={closeEditor}
	>
		<CoverField
			label="Cover"
			src={coverPreview.url ??
				coverSrcAtSize(
					describeAdminCover({
						kind: 'album',
						id: editedAlbum.id,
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
		<TextField
			label="Description"
			placeholder="Enter a description…"
			isMultiline
			isDisabled={saveAction.isBusy}
			bind:value={editedDescription}
		/>
		<AdminCollectionSongs
			collection={{ kind: 'album', id: editedAlbum.id }}
			bind:trackIds={editedTrackIds}
		/>
	</AdminEditDialog>
{/if}

{#if deletion.target}
	<AdminDeleteConfirmation
		name={deletion.target.title}
		kind="album"
		isDeleting={deletion.action.isBusy}
		bind:reason={deletion.reason}
		onConfirm={deleteAlbum}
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
