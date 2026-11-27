<script lang="ts">
	import { page } from '$app/state';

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
	import { formatSongCount, isAdminAlbum, toAdminCoverSrc } from '#lib/data/admin';
	import { coverSrcAtSize } from '#lib/data/artwork';
	import { ObjectUrlPreview } from '#lib/utils/object-url-preview.svelte.ts';
	import type { AdminAlbum } from '#lib/types/admin';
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
	let editedDescription = $state('');
	let changeReason = $state('');
	const coverPreview = new ObjectUrlPreview();

	function openEditor(album: AdminAlbum) {
		coverPreview.release();
		editedAlbum = album;
		editedTitle = album.title;
		editedDescription = album.description;
		changeReason = '';
	}

	function showPage(changes: Record<string, string>, options = { replace: false }) {
		void showSearchParams(page.url, changes, options);
	}

	function closeEditor() {
		coverPreview.release();
		editedAlbum = null;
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
		<AdminRowActions name={album.title} onEdit={() => openEditor(album)} />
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
		<AdminSearchField label="Search albums" placeholder="Search albums…" bind:value={search.text} />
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
		saveUnavailableReason="Illustrative changes cannot be saved."
		bind:reason={changeReason}
		onClose={closeEditor}
	>
		<CoverField
			label="Cover"
			src={coverPreview.url ?? coverSrcAtSize(describeCover(editedAlbum.id), 'medium')}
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
		<AdminCollectionSongs collection={{ kind: 'album', id: editedAlbum.id }} />
	</AdminEditDialog>
{/if}
