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

	/* The table keeps one row spacing after its last row, so this tops the bottom gap up to the page inset used by /music. */
	@container application (min-width: 1025px) {
		.admin-page:has(> :global(.admin-table:last-child)) {
			padding-bottom: var(--musify-spacing-small);
		}

		/* The scroll area runs to the panel edge like on /music, instead of the shell's extra table inset. */
		:global(main[data-scroll-mode='regions']:not(.has-player):has(> .admin-page)) {
			padding-bottom: 0;
		}
	}

	@container application (max-width: 1024px) {
		.admin-page {
			box-sizing: border-box;
			height: 100%;
			padding: var(--musify-spacing-medium) var(--musify-spacing-large) var(--musify-spacing-large);
			overflow-y: auto;
		}

		.admin-page > :global(*) {
			flex-shrink: 0;
		}
	}
</style>
