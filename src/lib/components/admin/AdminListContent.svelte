<script lang="ts" generics="Item">
	import type { Snippet } from 'svelte';

	import type { AdminList } from '#lib/admin/admin-list.svelte.ts';
	import InfiniteScrollTrigger from '#lib/components/ui/InfiniteScrollTrigger.svelte';
	import LoadError from '#lib/components/ui/LoadError.svelte';
	import LoadingStatus from '#lib/components/ui/LoadingStatus.svelte';

	type Props = {
		list: AdminList<Item>;
		loadingLabel: string;
		/** The table with the rows of the list. */
		children: Snippet;
	};

	let { list, loadingLabel, children }: Props = $props();
</script>

{#if list.firstPage.isPending}
	<LoadingStatus label={loadingLabel} />
{/if}
{#if list.firstPage.errorMessage}
	<LoadError message={list.firstPage.errorMessage} />
{:else}
	{@render children()}
{/if}
<InfiniteScrollTrigger
	hasMore={list.pages.hasMore}
	isLoading={list.pages.isLoading}
	hasError={list.pages.hasError}
	onLoadMore={() => void list.pages.loadMore()}
	onRetry={() => void list.pages.retry()}
/>
