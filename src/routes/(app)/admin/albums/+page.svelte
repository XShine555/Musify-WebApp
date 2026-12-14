<script lang="ts">
	import { page } from '$app/state';

	import { AdminAction } from '#lib/admin/admin-action.svelte.ts';
	import { deleteAdminResource, saveAdminChange } from '#lib/admin/changes.ts';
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
	import { formatSongCount, isAdminAlbum, toAdminCoverSrc } from '#lib/data/admin';
	import { coverSrcAtSize } from '#lib/data/artwork';
	import { ObjectUrlPreview } from '#lib/utils/object-url-preview.svelte.ts';
	import type { AdminAlbum, AdminUserOption } from '#lib/types/admin';
	import InfiniteScrollTrigger from '#lib/components/ui/InfiniteScrollTrigger.svelte';
	import { fetchItemPage, InfinitePages } from '#lib/utils/infinite-pages.svelte.ts';
	import { showSearchParams } from '#lib/utils/search-params.ts';
	import { UrlSearchText } from '#lib/utils/url-search-text.svelte.ts';
	import { resolveTheme, themeHref } from '#lib/theme/navigation';
	import type { PageProps } from '#route-types/(app)/admin/albums';

	const COLUMNS = [
		{ id: 'album', label: 'Album', width: '42%' },
		{ id: 'owner', label: 'Owner', width: '40%' },
		{ id: 'songs', label: 'Songs', width: '8%' },
		{ id: 'action', label: 'Actions', width: 'auto', hideLabel: true }
	];

	let { data }: PageProps = $props();

	// Illustrative ids never reach the API, so the preview keeps the placeholders.
	function describeCover(id: string) {
		return data.isIllustrative ? undefined : toAdminCoverSrc('album', id);
	}

	// Opens the album as any other listener would see it.
	function describeOpenAction(item: AdminAlbum) {
		return {
			kind: 'link' as const,
			label: `Open ${item.title}`,
			href: themeHref(`/albums/${encodeURIComponent(item.id)}`, resolveTheme(page.url))
		};
	}

	const search = new UrlSearchText({
		readSearch: () => data.query.search,
		submit: (text) => showPage({ q: text }, { replace: true })
	});

	const list = new InfinitePages({
		readFirstPage: () => data.albums,
		fetchPage: (pageNumber, signal) =>
			fetchItemPage({
				url: page.url,
				endpoint: '/api/admin/albums',
				pageNumber,
				signal,
				isItem: isAdminAlbum
			}),
		readKey: (album) => album.id
	});

	let editedAlbum = $state<AdminAlbum | null>(null);
	let editedTitle = $state('');
	let editedOwner = $state<AdminUserOption | null>(null);
	let editedDescription = $state('');
	let changeReason = $state('');
	let editedTrackIds = $state<string[] | null>(null);
	const coverPreview = new ObjectUrlPreview();
	const saveAction = new AdminAction();

	let deletedAlbum = $state<AdminAlbum | null>(null);
	let deletionReason = $state('');
	const deleteAction = new AdminAction();

	function openEditor(album: AdminAlbum) {
		coverPreview.release();
		editedAlbum = album;
		editedTitle = album.title;
		editedOwner = { id: album.ownerUserId, name: album.owner };
		editedDescription = album.description;
		editedTrackIds = null;
		changeReason = '';
	}

	function showPage(changes: Record<string, string>, options = { replace: false }) {
		void showSearchParams(page.url, changes, options);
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

			list.replaceItem(changed);
			closeEditor();
		});
	}

	// Illustrative albums have no API id, so they cannot be deleted.
	function describeDeleteAction(album: AdminAlbum) {
		return data.isIllustrative ? null : () => openDeletion(album);
	}

	function openDeletion(album: AdminAlbum) {
		deletedAlbum = album;
		deletionReason = '';
	}

	function closeDeletion() {
		deletedAlbum = null;
	}

	function deleteAlbum() {
		const album = deletedAlbum;

		if (!album) {
			return;
		}

		const reason = deletionReason.trim();

		void deleteAction.run(async () => {
			await deleteAdminResource({ resource: { kind: 'album', id: album.id }, reason });
			list.removeItem(album.id);
			closeDeletion();
		});
	}
</script>

<svelte:head><title>Albums - Administration - Musify</title></svelte:head>

{#snippet cell(album: AdminAlbum, columnId: string)}
	{#if columnId === 'album'}
		<AdminPrimaryCell
			kind="album"
			coverSrc={describeCover(album.id)}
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
		coverSrc={describeCover(album.id)}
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
		<AdminSearchField label="Search albums" placeholder="Search albums" bind:value={search.text} />
	</AdminFilterBar>

	<AdminDataTable
		label="Albums"
		columns={COLUMNS}
		rows={list.items}
		rowId={(album) => album.id}
		{cell}
		{compactRow}
		emptyMessage="No albums match this search."
	/>
	<InfiniteScrollTrigger
		hasMore={list.hasMore}
		isLoading={list.isLoading}
		hasError={list.hasError}
		onLoadMore={() => void list.loadMore()}
		onRetry={() => void list.retry()}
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
			src={coverPreview.url ?? coverSrcAtSize(describeCover(editedAlbum.id), 'medium')}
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

{#if deletedAlbum}
	<AdminDeleteConfirmation
		name={deletedAlbum.title}
		kind="album"
		isDeleting={deleteAction.isBusy}
		bind:reason={deletionReason}
		onConfirm={deleteAlbum}
		onClose={closeDeletion}
	/>
{/if}

{#if saveAction.hasFailed}
	<AdminFailureModal
		isRetrying={saveAction.isBusy}
		onDismiss={() => saveAction.dismissFailure()}
		onRetry={() => void saveAction.retry()}
	/>
{/if}

{#if deleteAction.hasFailed}
	<AdminFailureModal
		isRetrying={deleteAction.isBusy}
		onDismiss={() => deleteAction.dismissFailure()}
		onRetry={() => void deleteAction.retry()}
	/>
{/if}
