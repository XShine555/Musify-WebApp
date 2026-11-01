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
			><Icon icon={leftIcon} width="16" height="16" /></button
		>
		<button class="current" type="button" aria-label={`Page ${currentPage}`} aria-current="page"
			>{currentPage}</button
		>
		<button
			type="button"
			aria-label="Next page"
			disabled={currentPage >= pageCount}
			onclick={() => (page = currentPage + 1)}
			><Icon icon={rightIcon} width="16" height="16" /></button
		>
	</nav>
</footer>

<style>
	footer {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		min-height: 48px;
		padding: 0 24px;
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
		width: 32px;
		height: 32px;
		padding: 0;
		border: 0;
		border-radius: var(--musify-radius-small);
		background: var(--musify-color-bg-raised);
		color: inherit;
		font: inherit;
		cursor: pointer;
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
