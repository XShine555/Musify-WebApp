<script lang="ts">
	import type { Snippet } from 'svelte';

	type Props = {
		children: Snippet;
	};

	let { children }: Props = $props();
</script>

<div data-page-content class="admin-page">
	{@render children()}
</div>

<style>
	.admin-page {
		--musify-control-background: var(--musify-color-bg-raised);
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-medium);
		min-width: 0;
	}

	@container application (max-width: 1024px) {
		.admin-page {
			box-sizing: border-box;
			height: 100%;
			padding: var(--musify-spacing-medium) var(--musify-spacing-extra-small)
				var(--musify-spacing-large);
			overflow-y: auto;
		}

		.admin-page > :global(*) {
			flex-shrink: 0;
		}
	}
</style>
