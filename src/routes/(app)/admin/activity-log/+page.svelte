<script lang="ts">
	import { PLACEHOLDER_ACTIVITY } from '#lib/data/placeholders';
	import { AdminList } from '#lib/admin/admin-list.svelte.ts';
	import AdminActivityTable from '#lib/components/admin/AdminActivityTable.svelte';
	import AdminFilterBar from '#lib/components/admin/AdminFilterBar.svelte';
	import AdminListContent from '#lib/components/admin/AdminListContent.svelte';
	import AdminPage from '#lib/components/admin/AdminPage.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import AdminSearchField from '#lib/components/admin/AdminSearchField.svelte';
	import { isAdminActivityEntry } from '#lib/data/admin';
	import type { PageProps } from '#route-types/(app)/admin/activity-log';

	let { data }: PageProps = $props();

	const list = new AdminList({
		readSearch: () => data.query.search,
		readFirstPage: () => data.activity,
		placeholderItems: PLACEHOLDER_ACTIVITY,
		endpoint: '/api/admin/activity',
		isItem: isAdminActivityEntry,
		readKey: (entry) => entry.id
	});
</script>

<svelte:head><title>Activity log - Administration - Musify</title></svelte:head>

<AdminPage>
	<PageHeader
		title="Activity log"
		description="Review catalog changes, who made them and the reasons recorded."
		compactDescription="Review changes to the catalog."
	/>

	<AdminFilterBar>
		<AdminSearchField
			label="Search activity"
			placeholder="Search activity"
			bind:value={list.search.text}
		/>
	</AdminFilterBar>

	<AdminListContent {list} loadingLabel="Loading activity">
		<AdminActivityTable
			entries={list.rows}
			showReason
			emptyMessage="No activity matches this search."
		/>
	</AdminListContent>
</AdminPage>
