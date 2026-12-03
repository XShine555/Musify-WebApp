<script lang="ts">
	import { page } from '$app/state';

	import AdminCompactRow from '#lib/components/admin/AdminCompactRow.svelte';
	import AdminDataTable from '#lib/components/admin/AdminDataTable.svelte';
	import AdminFilterBar from '#lib/components/admin/AdminFilterBar.svelte';
	import AdminPage from '#lib/components/admin/AdminPage.svelte';
	import AdminPageHeading from '#lib/components/admin/AdminPageHeading.svelte';
	import AdminPrimaryCell from '#lib/components/admin/AdminPrimaryCell.svelte';
	import AdminSearchField from '#lib/components/admin/AdminSearchField.svelte';
	import InfiniteScrollTrigger from '#lib/components/ui/InfiniteScrollTrigger.svelte';
	import { describeUserRole, isAdminUser } from '#lib/data/admin';
	import { resolveTheme, themeHref } from '#lib/theme/navigation';
	import type { AdminRowAction, AdminUser } from '#lib/types/admin';
	import { fetchItemPage, InfinitePages } from '#lib/utils/infinite-pages.svelte.ts';
	import { showSearchParams } from '#lib/utils/search-params.ts';
	import { UrlSearchText } from '#lib/utils/url-search-text.svelte.ts';
	import type { PageProps } from '#route-types/(app)/admin/users';

	const COLUMNS = [
		{ id: 'name', label: 'Name', width: '34%' },
		{ id: 'account', label: 'Account', width: '34%' },
		{ id: 'role', label: 'Role', width: '32%' }
	];

	let { data }: PageProps = $props();

	const search = new UrlSearchText({
		readSearch: () => data.query.search,
		submit: (text) => showPage({ q: text }, { replace: true })
	});

	const list = new InfinitePages({
		readFirstPage: () => data.users,
		fetchPage: (pageNumber, signal) =>
			fetchItemPage({
				url: page.url,
				endpoint: '/api/admin/users',
				pageNumber,
				signal,
				isItem: isAdminUser
			}),
		readKey: (user) => user.id
	});

	function describeProfileAction(user: AdminUser): AdminRowAction {
		return {
			kind: 'link',
			label: `Open ${user.name}'s profile`,
			href: themeHref(`/user/${encodeURIComponent(user.id)}`, resolveTheme(page.url))
		};
	}

	function showPage(changes: Record<string, string>, options = { replace: false }) {
		void showSearchParams(page.url, changes, options);
	}
</script>

<svelte:head><title>Users - Administration - Musify</title></svelte:head>

{#snippet cell(user: AdminUser, columnId: string)}
	{#if columnId === 'name'}
		<AdminPrimaryCell kind="user" name={user.name} action={describeProfileAction(user)} />
	{:else if columnId === 'account'}
		{user.account}
	{:else}
		{describeUserRole(user.role)}
	{/if}
{/snippet}

{#snippet compactRow(user: AdminUser)}
	<AdminCompactRow kind="user" name={user.name} action={describeProfileAction(user)}>
		{#snippet meta()}
			<span>{user.account}</span>
		{/snippet}
		{#snippet trailing()}
			<span class="role">{describeUserRole(user.role)}</span>
		{/snippet}
	</AdminCompactRow>
{/snippet}

<AdminPage>
	<AdminPageHeading
		title="Users"
		description="Review the accounts and roles associated with the catalog."
		compactDescription="Review accounts and their roles."
	/>

	<AdminFilterBar>
		<AdminSearchField label="Search users" placeholder="Search users" bind:value={search.text} />
	</AdminFilterBar>

	<AdminDataTable
		label="Users"
		columns={COLUMNS}
		rows={list.items}
		rowId={(user) => user.id}
		{cell}
		{compactRow}
		emptyMessage="No users match this search."
	/>
	<InfiniteScrollTrigger
		hasMore={list.hasMore}
		isLoading={list.isLoading}
		hasError={list.hasError}
		onLoadMore={() => void list.loadMore()}
		onRetry={() => void list.retry()}
	/>
</AdminPage>

<style>
	.role {
		padding: var(--musify-spacing-minimal) var(--musify-spacing-small);
		border-radius: var(--musify-radius-fully-rounded);
		background: var(--musify-color-bg-on-raised);
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-extra-small);
		line-height: var(--musify-line-height-medium);
	}
</style>
