<script lang="ts">
	import Icon from '@iconify/svelte';
	import leftIcon from '@iconify-icons/ant-design/left-outlined';
	import rightIcon from '@iconify-icons/ant-design/right-outlined';

	let {
		total,
		page = $bindable(1),
		pageSize = 8
	}: { total: number; page?: number; pageSize?: number } = $props();
	const pageCount = $derived(Math.max(1, Math.ceil(total / pageSize)));
	const currentPage = $derived(Math.min(page, pageCount));
</script>

<footer>
	<span
		>Showing {total ? (currentPage - 1) * pageSize + 1 : 0}-{Math.min(
			currentPage * pageSize,
			total
		)} of {total} songs</span
	>
	<nav aria-label="Song pages">
		<button
			type="button"
			aria-label="Previous page"
			disabled={currentPage <= 1}
			onclick={() => (page = currentPage - 1)}
			><Icon class="pagination-icon" icon={leftIcon} /></button
		>
		<button class="current" type="button" aria-label={`Page ${currentPage}`} aria-current="page"
			>{currentPage}</button
		>
		<button
			type="button"
			aria-label="Next page"
			disabled={currentPage >= pageCount}
			onclick={() => (page = currentPage + 1)}
			><Icon class="pagination-icon" icon={rightIcon} /></button
		>
	</nav>
</footer>

<style>
	footer {
		--musify-table-pagination-gap: 16px;
		--musify-table-pagination-min-height: 48px;
		--musify-table-pagination-padding-inline: 24px;
		--musify-table-pagination-button-size: 32px;
		--musify-table-pagination-icon-size: 16px;

		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--musify-table-pagination-gap);
		min-height: var(--musify-table-pagination-min-height);
		padding: 0 var(--musify-table-pagination-padding-inline);
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-label);
	}
	nav {
		display: flex;
		gap: var(--musify-spacing-extra-small);
	}
	button {
		display: flex;
		align-items: center;
		justify-content: center;
		width: var(--musify-table-pagination-button-size);
		height: var(--musify-table-pagination-button-size);
		padding: 0;
		border: 0;
		border-radius: var(--musify-radius-small);
		background: var(--musify-color-bg-raised);
		color: inherit;
		font: inherit;
		cursor: pointer;
	}
	button :global(.pagination-icon) {
		width: var(--musify-table-pagination-icon-size);
		height: var(--musify-table-pagination-icon-size);
	}
	.current {
		background: var(--musify-color-accent-primary);
		color: var(--musify-color-text-on-accent);
	}
	button:disabled {
		opacity: 0.4;
		cursor: default;
	}
</style>
