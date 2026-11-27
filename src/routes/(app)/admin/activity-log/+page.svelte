<script lang="ts">
	import { page } from '$app/state';

	import AdminActivityTable from '#lib/components/admin/AdminActivityTable.svelte';
	import AdminFilterBar from '#lib/components/admin/AdminFilterBar.svelte';
	import AdminPage from '#lib/components/admin/AdminPage.svelte';
	import AdminPageHeading from '#lib/components/admin/AdminPageHeading.svelte';
	import AdminSearchField from '#lib/components/admin/AdminSearchField.svelte';
	import InfiniteScrollTrigger from '#lib/components/ui/InfiniteScrollTrigger.svelte';
	import { fetchItemPage, InfinitePages } from '#lib/utils/infinite-pages.svelte.ts';
	import { showSearchParams } from '#lib/utils/search-params.ts';
	import { UrlSearchText } from '#lib/utils/url-search-text.svelte.ts';
	import { isAdminActivityEntry } from '#lib/data/admin';
	import type { PageProps } from '#route-types/(app)/admin/activity-log';

	let { data }: PageProps = $props();

	const search = new UrlSearchText({
		readSearch: () => data.query.search,
		submit: (text) => showPage({ q: text }, { replace: true })
	});

	const list = new InfinitePages({
		readFirstPage: () => data.activity,
		fetchPage: (pageNumber, signal) =>
			fetchItemPage({
				url: page.url,
				endpoint: '/api/admin/activity',
				pageNumber,
				signal,
				isItem: isAdminActivityEntry
			}),
		readKey: (entry) => entry.id
	});

	function showPage(changes: Record<string, string>, options = { replace: false }) {
		void showSearchParams(page.url, changes, options);
	}
</script>

<svelte:head><title>Activity log - Administration - Musify</title></svelte:head>

<AdminPage>
	<AdminPageHeading
		title="Activity log"
		description="Review catalog changes, who made them and the reasons recorded."
		compactDescription="Review changes to the catalog."
	/>

	<AdminFilterBar>
		<AdminSearchField
			label="Search activity"
			placeholder="Search activity…"
			bind:value={search.text}
		/>
	</AdminFilterBar>

	<AdminActivityTable
		entries={list.items}
		showReason
		emptyMessage="No activity matches this search."
	/>
	<InfiniteScrollTrigger
		hasMore={list.hasMore}
		isLoading={list.isLoading}
		hasError={list.hasError}
		onLoadMore={() => void list.loadMore()}
		onRetry={() => void list.retry()}
	/>
</AdminPage>
