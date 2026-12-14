<script lang="ts">
	import AdminDataTable from '#lib/components/admin/AdminDataTable.svelte';
	import AdminResourceIcon from '#lib/components/admin/AdminResourceIcon.svelte';
	import { formatActivityDate } from '#lib/data/admin';
	import type { AdminActivityEntry } from '#lib/types/admin';

	type Props = {
		entries: readonly AdminActivityEntry[];
		showReason: boolean;
		emptyMessage: string;
	};

	let { entries, showReason, emptyMessage }: Props = $props();

	const OVERVIEW_COLUMNS = [
		{ id: 'change', label: 'Change', width: '28%' },
		{ id: 'resource', label: 'Resource', width: '25%' },
		{ id: 'actor', label: 'Actor', width: '22%' },
		{ id: 'date', label: 'Date', width: '25%' }
	];
	const LOG_COLUMNS = [
		{ id: 'change', label: 'Change', width: '17.5%' },
		{ id: 'resource', label: 'Resource', width: '17.5%' },
		{ id: 'actor', label: 'Actor', width: '15%' },
		{ id: 'reason', label: 'Reason', width: '25%' },
		{ id: 'date', label: 'Date', width: '25%' }
	];
	const columns = $derived(showReason ? LOG_COLUMNS : OVERVIEW_COLUMNS);
</script>

{#snippet cell(entry: AdminActivityEntry, columnId: string)}
	{#if columnId === 'change'}
		<span class="change" data-bone="text">{entry.change}</span>
	{:else if columnId === 'resource'}
		<span class="resource">
			<AdminResourceIcon kind={entry.resourceKind} />
			<span class="resource-name" data-bone="text">{entry.resourceName}</span>
		</span>
	{:else if columnId === 'actor'}
		{entry.actor}
	{:else if columnId === 'reason'}
		{entry.reason}
	{:else}
		<time datetime={entry.occurredAtUtc}>{formatActivityDate(entry.occurredAtUtc)}</time>
	{/if}
{/snippet}

{#snippet compactRow(entry: AdminActivityEntry)}
	<div class="compact">
		<AdminResourceIcon kind={entry.resourceKind} />
		<div class="compact-text">
			<span class="change" data-bone="text">{entry.change}</span>
			<span class="resource-name" data-bone="text">{entry.resourceName}</span>
			{#if showReason}
				<span class="meta" data-bone="text">{entry.reason}</span>
			{/if}
			<span class="meta" data-bone="text">
				{entry.actor},
				<time datetime={entry.occurredAtUtc}>{formatActivityDate(entry.occurredAtUtc)}</time>
			</span>
		</div>
	</div>
{/snippet}

<AdminDataTable
	label={showReason ? 'Activity log' : 'Recent activity'}
	{columns}
	rows={entries}
	rowId={(entry) => entry.id}
	{cell}
	{compactRow}
	{emptyMessage}
	textAlign="start"
/>

<style>
	.change {
		color: var(--musify-color-text-primary);
		font-weight: var(--musify-font-weight-medium);
	}

	.resource {
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-small);
		min-width: 0;
	}

	.resource-name {
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.compact {
		--musify-admin-resource-tile-size: 32px;
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-small);
		padding: var(--musify-spacing-small);
	}

	.compact-text {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-minimal);
		min-width: 0;
	}

	.compact-text .change {
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
	}

	.compact-text .resource-name {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-label);
		white-space: nowrap;
	}

	.meta {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-extra-small);
		line-height: var(--musify-line-height-medium);
	}
</style>
