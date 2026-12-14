<script lang="ts">
	import { PLACEHOLDER_ACTIVITY } from '#lib/data/placeholders';
	import LoadingStatus from '#lib/components/ui/LoadingStatus.svelte';
	import LoadError from '#lib/components/ui/LoadError.svelte';
	import { AdminList } from '#lib/admin/admin-list.svelte.ts';
	import AdminActivityTable from '#lib/components/admin/AdminActivityTable.svelte';
	import AdminFilterBar from '#lib/components/admin/AdminFilterBar.svelte';
	import AdminPage from '#lib/components/admin/AdminPage.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import AdminSearchField from '#lib/components/admin/AdminSearchField.svelte';
	import InfiniteScrollTrigger from '#lib/components/ui/InfiniteScrollTrigger.svelte';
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

	{#if list.firstPage.isPending}
		<LoadingStatus label="Loading activity" />
	{/if}
	{#if list.firstPage.errorMessage}
		<LoadError message={list.firstPage.errorMessage} />
	{:else}
		<AdminActivityTable
			entries={list.rows}
			showReason
			emptyMessage="No activity matches this search."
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
