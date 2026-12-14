<script lang="ts">
	import LoadingStatus from '#lib/components/ui/LoadingStatus.svelte';

	type Props = {
		hasMore: boolean;
		isLoading: boolean;
		hasError: boolean;
		onLoadMore: () => void;
		onRetry: () => void;
	};

	// Starts loading a little before the end so scrolling rarely has to wait.
	const PRELOAD_MARGIN = '0px 0px 320px 0px';

	let { hasMore, isLoading, hasError, onLoadMore, onRetry }: Props = $props();

	let marker = $state<HTMLDivElement>();

	// A new observer after every load reports at once if the end is still visible.
	$effect(() => {
		if (!marker || !hasMore || isLoading || hasError) {
			return;
		}

		const observer = new IntersectionObserver(
			(entries) => {
				if (entries.some((entry) => entry.isIntersecting)) {
					onLoadMore();
				}
			},
			{ rootMargin: PRELOAD_MARGIN }
		);

		observer.observe(marker);

		return () => observer.disconnect();
	});
</script>

{#if hasMore}
	<div class="end" bind:this={marker}>
		{#if isLoading}
			<LoadingStatus label="Loading more results" />
		{:else if hasError}
			<p role="alert">
				More results could not be loaded.
				<button type="button" onclick={onRetry}>Try again</button>
			</p>
		{/if}
	</div>
{/if}

<style>
	.end {
		min-height: 1px;
	}

	p {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: var(--musify-spacing-small);
		margin: 0;
		padding: var(--musify-spacing-medium);
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-small);
	}

	button {
		padding: var(--musify-spacing-extra-small) var(--musify-spacing-small);
		border: 0;
		border-radius: var(--musify-radius-small);
		background: var(--musify-color-bg-raised);
		color: var(--musify-color-text-primary);
		font: inherit;
		cursor: pointer;
	}
</style>
