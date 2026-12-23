<script lang="ts">
	import { PLACEHOLDER_ADMIN_USERS } from '#lib/data/placeholders';
	import { AdminList } from '#lib/admin/admin-list.svelte.ts';
	import AdminCompactRow from '#lib/components/admin/AdminCompactRow.svelte';
	import AdminDataTable from '#lib/components/admin/AdminDataTable.svelte';
	import AdminFilterBar from '#lib/components/admin/AdminFilterBar.svelte';
	import AdminListContent from '#lib/components/admin/AdminListContent.svelte';
	import AdminPage from '#lib/components/admin/AdminPage.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import AdminPrimaryCell from '#lib/components/admin/AdminPrimaryCell.svelte';
	import AdminSearchField from '#lib/components/admin/AdminSearchField.svelte';
	import { describeUserRole, isAdminUser } from '#lib/data/admin';
	import type { AdminRowAction, AdminUser } from '#lib/types/admin';
	import type { PageProps } from '#route-types/(app)/admin/users';

	const COLUMNS = [
		{ id: 'name', label: 'Name', width: '34%' },
		{ id: 'account', label: 'Account', width: '34%' },
		{ id: 'role', label: 'Role', width: '32%' }
	];

	let { data }: PageProps = $props();

	const list = new AdminList({
		readSearch: () => data.query.search,
		readFirstPage: () => data.users,
		placeholderItems: PLACEHOLDER_ADMIN_USERS,
		endpoint: '/api/admin/users',
		isItem: isAdminUser,
		readKey: (user) => user.id
	});

	function describeProfileAction(user: AdminUser): AdminRowAction {
		return {
			kind: 'link',
			label: `Open ${user.name}'s profile`,
			href: `/user/${encodeURIComponent(user.id)}`
		};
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
	<PageHeader
		title="Users"
		description="Review the accounts and roles associated with the catalog."
		compactDescription="Review accounts and their roles."
	/>

	<AdminFilterBar>
		<AdminSearchField
			label="Search users"
			placeholder="Search users"
			bind:value={list.search.text}
		/>
	</AdminFilterBar>

	<AdminListContent {list} loadingLabel="Loading users">
		<AdminDataTable
			rows={list.rows}
			label="Users"
			columns={COLUMNS}
			rowId={(user) => user.id}
			{cell}
			{compactRow}
			emptyMessage="No users match this search."
		/>
	</AdminListContent>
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
