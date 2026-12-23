<script lang="ts" generics="Row">
	import type { Snippet } from 'svelte';

	import { isPlaceholder } from '#lib/data/placeholders';

	type Column = {
		id: string;
		label: string;
		width?: string;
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
		layout?: 'default' | 'songs';
	};

	let {
		label,
		columns,
		rows,
		rowId,
		cell,
		compactRow,
		emptyMessage,
		textAlign = 'end',
		layout = 'default'
	}: Props = $props();
</script>

<div
	class="admin-table"
	class:musify-song-data-table-scroll={layout === 'songs'}
	data-text-align={textAlign}
>
	<table
		class="musify-data-table"
		class:musify-song-data-table={layout === 'songs'}
		aria-label={label}
	>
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
				<tr class:musify-skeleton={isPlaceholder(rowId(row))} inert={isPlaceholder(rowId(row))}>
					{#each columns as column, columnIndex (column.id)}
						<td data-column={column.id}>
							<!-- The first and the action columns mark their own parts. -->
							{#if isPlaceholder(rowId(row)) && columnIndex > 0 && column.id !== 'action'}
								<span data-bone="text">{@render cell(row, column.id)}</span>
							{:else}
								{@render cell(row, column.id)}
							{/if}
						</td>
					{/each}
				</tr>
			{/each}
		</tbody>
	</table>

	<ul class="compact-list" aria-label={label}>
		{#each rows as row (rowId(row))}
			<li class:musify-skeleton={isPlaceholder(rowId(row))} inert={isPlaceholder(rowId(row))}>
				{@render compactRow(row)}
			</li>
		{/each}
	</ul>

	{#if rows.length === 0}
		<p class="empty" role="status">{emptyMessage}</p>
	{/if}
</div>

<style>
	.admin-table {
		min-width: 0;
		width: 100%;
	}

	th,
	td {
		text-align: left;
	}

	[data-text-align='end'] th:not(:first-child),
	[data-text-align='end'] td:not(:first-child) {
		text-align: right;
	}

	th[data-column='action'],
	td[data-column='action'] {
		text-align: center;
	}

	tbody tr {
		position: relative;
	}

	td :global(.actions) {
		position: relative;
		z-index: 1;
		justify-content: center;
		opacity: 0;
	}

	tbody tr:hover :global(.actions),
	tbody tr:is(:focus-visible, :has(:focus-visible)) :global(.actions) {
		opacity: 1;
	}

	.compact-list {
		display: none;
		flex-direction: column;
		gap: var(--musify-data-table-row-gap);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.compact-list li {
		min-width: 0;
		border-radius: var(--musify-radius-medium);
		background: var(--musify-color-bg-raised);
		transition: background-color var(--musify-motion-duration-fast)
			var(--musify-motion-ease-standard);
	}

	@media (hover: hover) and (pointer: fine) {
		.compact-list li:hover {
			background: var(--musify-color-bg-hover);
		}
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
