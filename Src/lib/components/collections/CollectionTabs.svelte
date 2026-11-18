<script lang="ts">
	let { collaborators = false }: { collaborators?: boolean } = $props();
</script>

<nav aria-label="Collection sections">
	<button type="button" class="active" aria-current="page">Songs</button>
	<button type="button" disabled title="Details are not available yet">Details</button>
	{#if collaborators}<button type="button" disabled title="Collaborators are not supported yet"
			>Collaborators</button
		>{/if}
	<button type="button" disabled title="Statistics are not available yet">Statistics</button>
</nav>

<style>
	nav {
		--musify-collection-tabs-height: 48px;
		--musify-collection-tabs-button-min-width: 128px;
		--musify-collection-tabs-active-button-min-width: 152px;
		--musify-collection-tabs-indicator-height: 2px;
		--musify-collection-tabs-divider-width: 1px;

		display: flex;
		flex-shrink: 0;
		gap: var(--musify-spacing-medium);
		height: var(--musify-collection-tabs-height);
		border-bottom: var(--musify-collection-tabs-divider-width) solid
			var(--musify-color-border-subtle);
	}
	button {
		min-width: var(--musify-collection-tabs-button-min-width);
		padding: 0 var(--musify-spacing-large);
		border: 0;
		border-bottom: var(--musify-collection-tabs-indicator-height) solid transparent;
		background: transparent;
		color: var(--musify-color-text-secondary);
		font: inherit;
		font-size: var(--musify-font-size-small);
	}
	.active {
		min-width: var(--musify-collection-tabs-active-button-min-width);
		border-bottom-color: var(--musify-color-accent-primary);
		color: var(--musify-color-accent-primary);
	}
</style>
