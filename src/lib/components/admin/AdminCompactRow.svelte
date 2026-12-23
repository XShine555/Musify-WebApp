<script lang="ts">
	import type { Snippet } from 'svelte';

	import AdminResourceIcon from '#lib/components/admin/AdminResourceIcon.svelte';
	import { resolveHref } from '#lib/utils/resolve-href';
	import type { AdminResourceKind, AdminRowAction } from '#lib/types/admin';

	type Props = {
		kind: AdminResourceKind | 'user';
		name: string;
		coverSrc?: string;
		/** Makes the whole row open a page or run an action, such as playing a song. */
		action?: AdminRowAction | null;
		meta: Snippet;
		trailing?: Snippet;
	};

	let { kind, name, coverSrc, action = null, meta, trailing }: Props = $props();
</script>

<div class="row">
	<AdminResourceIcon {kind} {coverSrc} />
	<div class="text">
		{#if action?.kind === 'link'}
			<a
				class="name musify-truncate"
				data-bone="text"
				href={resolveHref(action.href)}
				aria-label={action.label}>{name}</a
			>
		{:else if action?.kind === 'button'}
			<button
				class="name musify-truncate"
				data-bone="text"
				type="button"
				aria-label={action.label}
				onclick={action.onActivate}>{name}</button
			>
		{:else}
			<span class="name musify-truncate" data-bone="text" title={name}>{name}</span>
		{/if}
		<span class="meta" data-bone="text">{@render meta()}</span>
	</div>
	{#if trailing}
		<div class="trailing">{@render trailing()}</div>
	{/if}
</div>

<style>
	.row {
		--musify-admin-resource-tile-size: var(--musify-data-table-compact-cover-size);
		box-sizing: border-box;
		position: relative;
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-small);
		min-width: 0;
		min-height: var(--musify-data-table-compact-row-min-height);
		padding: var(--musify-data-table-compact-row-padding);
	}

	.text {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: var(--musify-spacing-minimal);
		min-width: 0;
	}

	.name {
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-small);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-large);
	}

	.meta {
		--musify-status-badge-plain-min-height: 18px;
		--musify-status-badge-plain-padding-block: 0;
		--musify-status-badge-plain-padding-inline: 0;
		display: flex;
		align-items: center;
		column-gap: var(--musify-spacing-small);
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-extra-small);
		line-height: var(--musify-line-height-medium);
	}

	/* One line, so a row keeps its height; the first item gives way and ends with an ellipsis. */
	.meta > :global(*) {
		flex-shrink: 0;
	}

	.meta > :global(:first-child) {
		flex-shrink: 1;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.trailing {
		display: flex;
		flex-shrink: 0;
		align-items: center;
	}

	.trailing:has(:global(:is(a[href], button))) {
		position: relative;
		z-index: 1;
	}

	a.name,
	button.name {
		min-width: 0;
		padding: 0;
		border: 0;
		background: none;
		font-family: inherit;
		text-align: start;
		text-decoration: none;
		cursor: pointer;
	}

	/* Stretches the name over its whole row, so the row background opens or plays it. */
	a.name::after,
	button.name::after {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: var(--musify-radius-medium);
	}

	a.name:focus-visible,
	button.name:focus-visible {
		outline: none;
	}

	a.name:focus-visible::after,
	button.name:focus-visible::after {
		outline: var(--musify-focus-ring-width) solid var(--musify-color-accent-primary);
		outline-offset: calc(var(--musify-focus-ring-offset) * -1);
	}
</style>
