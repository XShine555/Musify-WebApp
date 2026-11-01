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
		display: flex;
		flex-shrink: 0;
		gap: var(--musify-spacing-medium);
		height: 48px;
		border-bottom: 1px solid var(--musify-color-border-subtle);
	}
	button {
		min-width: 128px;
		padding: 0 24px;
		border: 0;
		border-bottom: 2px solid transparent;
		background: transparent;
		color: var(--musify-color-text-secondary);
		font: inherit;
		font-size: var(--musify-font-size-small);
	}
	.active {
		min-width: 152px;
		border-bottom-color: var(--musify-color-accent-primary);
		color: var(--musify-color-accent-primary);
	}
</style>
