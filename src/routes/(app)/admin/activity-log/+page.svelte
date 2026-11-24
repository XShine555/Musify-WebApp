<script lang="ts">
	import AdminActivityTable from '#lib/components/admin/AdminActivityTable.svelte';
	import AdminFilterBar from '#lib/components/admin/AdminFilterBar.svelte';
	import AdminPage from '#lib/components/admin/AdminPage.svelte';
	import AdminPageHeading from '#lib/components/admin/AdminPageHeading.svelte';
	import AdminSearchField from '#lib/components/admin/AdminSearchField.svelte';
	import { filterAdminActivity } from '#lib/data/admin';
	import type { PageProps } from '#route-types/(app)/admin/activity-log';

	let { data }: PageProps = $props();

	let query = $state('');

	const entries = $derived(filterAdminActivity(data.admin.activity, query));
</script>

<svelte:head><title>Activity log - Administration - Musify</title></svelte:head>

<AdminPage>
	<AdminPageHeading
		title="Activity log"
		description="Review catalog changes, who made them and the reasons recorded."
		compactDescription="Review changes to the catalog."
	/>

	<AdminFilterBar>
		<AdminSearchField label="Search activity" placeholder="Search activity…" bind:value={query} />
	</AdminFilterBar>

	<AdminActivityTable {entries} showReason emptyMessage="No activity matches this search." />
</AdminPage>
