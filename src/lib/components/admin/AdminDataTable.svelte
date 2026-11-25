<script lang="ts" generics="Row">
	import type { Snippet } from 'svelte';

	type Column = {
		id: string;
		label: string;
		width: string;
		hideLabel?: boolean;
	};

	type Props = {
		label: string;
		columns: readonly Column[];
		rows: readonly Row[];
		rowId: (row: Row) => string;
		cell: Snippet<[Row, string]>;
		compactRow: Snippet<[Row]>;
		emptyMessage: string;
		textAlign?: 'start' | 'end';
	};

	let {
		label,
		columns,
		rows,
		rowId,
		cell,
		compactRow,
		emptyMessage,
		textAlign = 'end'
	}: Props = $props();
</script>

<div class="admin-table" data-text-align={textAlign}>
	<table aria-label={label}>
		<colgroup>
			{#each columns as column (column.id)}
				<col style:width={column.width} />
			{/each}
		</colgroup>
		<thead>
			<tr>
				{#each columns as column (column.id)}
					<th scope="col" data-column={column.id}>
						{#if column.hideLabel}
							<span class="musify-visually-hidden">{column.label}</span>
						{:else}
							{column.label}
						{/if}
					</th>
				{/each}
			</tr>
		</thead>
		<tbody>
			{#each rows as row (rowId(row))}
				<tr>
					{#each columns as column (column.id)}
						<td data-column={column.id}>{@render cell(row, column.id)}</td>
					{/each}
				</tr>
			{/each}
		</tbody>
	</table>

	<ul class="compact-list" aria-label={label}>
		{#each rows as row (rowId(row))}
			<li>{@render compactRow(row)}</li>
		{/each}
	</ul>

	{#if rows.length === 0}
		<p class="empty" role="status">{emptyMessage}</p>
	{/if}
</div>

<style>
	.admin-table {
		--musify-admin-table-header-height: 40px;
		--musify-admin-table-row-height: 72px;
		min-width: 0;
		width: 100%;
	}

	table {
		width: 100%;
		table-layout: fixed;
		border-collapse: separate;
		border-spacing: 0 var(--musify-spacing-small);
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-label);
		line-height: var(--musify-line-height-heading-small);
	}

	th,
	td {
		box-sizing: border-box;
		min-width: 0;
		padding: 0;
		text-align: left;
		vertical-align: middle;
	}

	[data-text-align='end'] th:not(:first-child),
	[data-text-align='end'] td:not(:first-child) {
		text-align: right;
	}

	th[data-column='action'],
	td[data-column='action'] {
		text-align: center;
	}

	td :global(.actions) {
		justify-content: center;
		opacity: 0;
	}

	tbody tr:hover :global(.actions),
	tbody tr:focus-within :global(.actions) {
		opacity: 1;
	}

	th {
		height: var(--musify-admin-table-header-height);
		padding-inline: var(--musify-spacing-medium);
		font-weight: var(--musify-font-weight-medium);
	}

	td {
		height: var(--musify-admin-table-row-height);
		padding-inline: var(--musify-spacing-medium);
		overflow: hidden;
		background: var(--musify-color-bg-raised);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	td:first-child {
		border-radius: var(--musify-radius-medium) 0 0 var(--musify-radius-medium);
	}

	td:last-child {
		border-radius: 0 var(--musify-radius-medium) var(--musify-radius-medium) 0;
	}

	tbody tr:hover td,
	tbody tr:focus-within td {
		background: var(--musify-color-bg-hover);
	}

	.compact-list {
		display: none;
		flex-direction: column;
		gap: var(--musify-spacing-small);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.compact-list li {
		min-width: 0;
		border-radius: var(--musify-radius-medium);
		background: var(--musify-color-bg-raised);
	}

	.empty {
		margin: var(--musify-spacing-large) 0 0;
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
		text-align: center;
	}

	@container application (max-width: 1024px) {
		table {
			display: none;
		}

		.compact-list {
			display: flex;
		}
	}
</style>
