<script lang="ts">
	import type { Snippet } from 'svelte';

	import AdminResourceIcon from '#lib/components/admin/AdminResourceIcon.svelte';
	import type { AdminResourceKind } from '#lib/types/admin';

	type Props = {
		kind: AdminResourceKind | 'user';
		name: string;
		meta: Snippet;
		trailing?: Snippet;
	};

	let { kind, name, meta, trailing }: Props = $props();
</script>

<div class="row">
	<AdminResourceIcon {kind} />
	<div class="text">
		<span class="name" title={name}>{name}</span>
		<span class="meta">{@render meta()}</span>
	</div>
	{#if trailing}
		<div class="trailing">{@render trailing()}</div>
	{/if}
</div>

<style>
	.row {
		--musify-admin-resource-tile-size: 32px;
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-small);
		min-width: 0;
		padding: var(--musify-spacing-small);
	}

	.text {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: var(--musify-spacing-minimal);
		min-width: 0;
	}

	.name {
		overflow: hidden;
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-small);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-large);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.meta {
		--musify-status-badge-plain-min-height: 18px;
		--musify-status-badge-plain-padding-block: 0;
		--musify-status-badge-plain-padding-inline: 0;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		column-gap: var(--musify-spacing-extra-small);
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-extra-small);
		line-height: var(--musify-line-height-medium);
	}

	.trailing {
		display: flex;
		flex-shrink: 0;
		align-items: center;
	}
</style>
