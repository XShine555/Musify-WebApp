<script lang="ts">
	import Icon from '@iconify/svelte';
	import closeIcon from '@iconify-icons/material-symbols/close';
	import AuthorLink from '#lib/components/music/AuthorLink.svelte';
	import type { Theme } from '#lib/theme/navigation';

	let {
		name,
		userId,
		theme,
		illustrative = false,
		removable = false
	}: {
		name: string;
		userId?: string;
		theme: Theme;
		illustrative?: boolean;
		removable?: boolean;
	} = $props();
</script>

<span class="author-pill">
	<span class="name"><AuthorLink {name} {userId} {theme} {illustrative} /></span>
	{#if removable}
		<button
			type="button"
			aria-label={`Remove ${name} author`}
			disabled
			title="Author editing is not supported by the API"
		>
			<Icon icon={closeIcon} width="10" height="10" />
		</button>
	{/if}
</span>

<style>
	.author-pill {
		box-sizing: border-box;
		display: inline-flex;
		min-width: 0;
		flex-shrink: 1;
		align-items: center;
		gap: var(--musify-spacing-extra-small);
		max-width: 100%;
		padding: 6px 12px;
		border-radius: var(--musify-radius-fully-rounded);
		background: var(--genre-tag-background, var(--musify-color-bg-raised));
		color: var(--table-tag-color, var(--musify-color-text-secondary));
		font-size: var(--musify-font-size-label);
		line-height: var(--musify-line-height-heading-small);
	}
	.name {
		min-width: 0;
		flex: 0 1 auto;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	button {
		display: inline-flex;
		flex: 0 0 auto;
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--musify-color-icon-secondary);
	}
</style>
