<script lang="ts">
	import Icon from '@iconify/svelte';
	import checkIcon from '@iconify-icons/ant-design/check-circle-filled';

	import Button from '#lib/components/ui/Button.svelte';
	import SelectField from '#lib/components/ui/SelectField.svelte';
	import UploadSongRow from '#lib/components/music/UploadSongRow.svelte';
	import { isDraftReady, type UploadDraft } from '#lib/upload/controller.ts';
	import type { GenreOption } from '#lib/data/upload';

	type Props = {
		drafts: readonly UploadDraft[];
		genres: readonly GenreOption[];
		author: string;
		busy: boolean;
		canUpload: boolean;
		onDelete: (id: string) => void;
		onChange: (
			id: string,
			changes: Pick<UploadDraft, 'title' | 'cover' | 'tags' | 'isExplicit'>
		) => void;
		onUpload: () => void;
	};
	let { drafts, genres, author, busy, canUpload, onDelete, onChange, onUpload }: Props = $props();
	let filter = $state('all');
	let sort = $state('recent');
	const readyCount = $derived(
		drafts.filter((draft) => isDraftReady(draft) || draft.stage === 'uploaded').length
	);
	const pendingCount = $derived(
		drafts.filter((draft) => draft.stage === 'draft' && !isDraftReady(draft)).length
	);
	const reviewCount = $derived(drafts.filter((draft) => draft.stage === 'failed').length);
	const processingCount = $derived(drafts.filter((draft) => draft.stage === 'uploading').length);
	const metadataProgress = $derived(
		Math.round(
			(drafts.reduce(
				(total, draft) =>
					total +
					Number(Boolean(draft.title.trim())) +
					Number(Boolean(draft.cover)) +
					Number(Boolean(draft.tags.length)),
				0
			) /
				Math.max(1, drafts.length * 3)) *
				100
		)
	);
	const visibleDrafts = $derived(
		drafts
			.filter(
				(draft) =>
					filter === 'all' ||
					(filter === 'ready' && (isDraftReady(draft) || draft.stage === 'uploaded')) ||
					(filter === 'pending' && draft.stage === 'draft' && !isDraftReady(draft)) ||
					(filter === 'review' && draft.stage === 'failed') ||
					(filter === 'processing' && draft.stage === 'uploading')
			)
			.toSorted((first, second) => (sort === 'title' ? first.title.localeCompare(second.title) : 0))
	);
	const tabs = $derived([
		{ value: 'all', label: 'All', count: drafts.length },
		{ value: 'ready', label: 'Ready', count: readyCount },
		{ value: 'pending', label: 'Pending', count: pendingCount },
		{ value: 'review', label: 'Review', count: reviewCount },
		{ value: 'processing', label: 'Processing', count: processingCount }
	]);
</script>

<div class="batch-review">
	<section class="summary" aria-label="Upload summary">
		<div class="added">
			<span class="check"><Icon icon={checkIcon} width="28" height="28" /></span>
			<div>
				<h2>{drafts.length} files added</h2>
				<p>Ready to edit and publish</p>
			</div>
		</div>
		<div class="metadata">
			<div><span>Metadata completed</span><strong>{metadataProgress}%</strong></div>
			<progress value={metadataProgress} max="100" aria-label="Metadata completed"></progress>
			<p>{readyCount} of {drafts.length} songs with all the information</p>
		</div>
	</section>
	<div class="filters">
		<nav aria-label="Filter upload status">
			{#each tabs as tab (tab.value)}<button
					class:active={filter === tab.value}
					data-tone={tab.value}
					type="button"
					aria-pressed={filter === tab.value}
					onclick={() => (filter = tab.value)}
					>{#if tab.value !== 'all'}<span class="dot" aria-hidden="true"></span>{/if}{tab.label} ({tab.count})</button
				>{/each}
		</nav>
		<div class="sort">
			<SelectField label="Sort files" bind:value={sort}
				><option value="recent">Most recent</option><option value="title">Title A-Z</option
				></SelectField
			>
		</div>
	</div>
	<section class="table-panel" aria-label="Files to upload">
		<div class="table-scroll">
			<table>
				<colgroup
					><col class="cover-column" /><col class="title-column" /><col
						class="authors-column"
					/><col class="status-column" /><col class="genres-column" /><col
						class="actions-column"
					/></colgroup
				><thead
					><tr
						><th>Cover</th><th>Song title</th><th>Authors</th><th>Status</th><th>Genres</th><th
							class="center">Actions</th
						></tr
					></thead
				><tbody
					>{#each visibleDrafts as draft (draft.id)}<UploadSongRow
							{draft}
							{genres}
							{author}
							{busy}
							onDelete={() => onDelete(draft.id)}
							onChange={(changes) => onChange(draft.id, changes)}
						/>{/each}</tbody
				>
			</table>
		</div>
		<footer>
			<div class="queue-summary">
				<span class="ready">●</span>{readyCount} songs ready<span class="pending">●</span
				>{pendingCount} with pending fields<span class="queued">●</span>{drafts.filter(
					(draft) => draft.stage !== 'uploaded'
				).length} queued
			</div>
			<Button
				label={`Upload all (${drafts.filter((draft) => draft.stage !== 'uploaded').length} songs)`}
				size="medium"
				disabled={!canUpload}
				onclick={onUpload}
			/>
		</footer>
	</section>
</div>

<style>
	.batch-review {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-height: 0;
		gap: var(--musify-spacing-medium);
		min-width: 0;
		width: 100%;
	}
	.summary {
		display: grid;
		grid-template-columns: 1fr 1.1fr;
		align-items: center;
		gap: 48px;
		min-height: 104px;
		padding: 0 24px;
		border-radius: var(--musify-radius-large);
		background: var(--musify-color-bg-surface);
	}
	.added {
		display: flex;
		align-items: center;
		gap: 24px;
	}
	.check {
		display: grid;
		place-items: center;
		width: 56px;
		height: 56px;
		border-radius: 50%;
		background: color-mix(in srgb, var(--musify-color-status-processed) 12%, transparent);
		color: var(--musify-color-status-processed);
	}
	h2,
	p {
		margin: 0;
	}
	h2 {
		font-size: var(--musify-font-size-heading-small);
		font-weight: 500;
	}
	p {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-small);
		margin-top: 8px;
	}
	.metadata {
		padding-left: 48px;
		border-left: 1px solid var(--musify-color-border-subtle);
		color: var(--musify-color-text-secondary);
	}
	.metadata > div {
		display: flex;
		justify-content: space-between;
	}
	strong {
		font-weight: 500;
		color: var(--musify-color-text-primary);
	}
	progress {
		appearance: none;
		display: block;
		width: 100%;
		height: 12px;
		margin-top: 8px;
		border: 0;
		border-radius: 8px;
		overflow: hidden;
		background: var(--musify-color-bg-raised);
		accent-color: var(--musify-color-accent-primary);
	}
	progress::-webkit-progress-bar {
		background: var(--musify-color-bg-raised);
	}
	progress::-webkit-progress-value {
		border-radius: 8px;
		background: var(--musify-color-accent-primary);
	}
	progress::-moz-progress-bar {
		border-radius: 8px;
		background: var(--musify-color-accent-primary);
	}
	.filters {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		min-height: 44px;
	}
	nav {
		display: flex;
		gap: 8px;
	}
	nav button {
		display: flex;
		align-items: center;
		gap: 8px;
		height: 40px;
		padding: 0 16px;
		border: 0;
		border-radius: var(--musify-radius-small);
		background: var(--musify-color-bg-surface);
		color: var(--musify-color-text-secondary);
		font: inherit;
		font-size: var(--musify-font-size-small);
		cursor: pointer;
	}
	nav button.active {
		background: var(--musify-color-accent-primary);
		color: var(--musify-color-text-on-accent);
	}
	.dot {
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: var(--musify-color-status-processed);
	}
	[data-tone='pending'] .dot {
		background: var(--musify-color-status-queued);
	}
	[data-tone='review'] .dot {
		background: var(--musify-color-status-error);
	}
	[data-tone='processing'] .dot {
		background: var(--musify-color-genre-blue-text);
	}
	.sort {
		width: 220px;
		flex-shrink: 0;
	}
	.table-panel {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-height: 0;
		overflow: hidden;
		border-radius: var(--musify-radius-large);
		background: var(--musify-color-bg-surface);
	}
	.table-scroll {
		flex: 1;
		min-height: 0;
		overflow: auto;
	}
	table {
		width: 100%;
		min-width: 960px;
		border-collapse: collapse;
		table-layout: fixed;
		font-size: var(--musify-font-size-label);
		line-height: var(--musify-line-height-heading-small);
		color: var(--musify-color-text-secondary);
	}
	.cover-column {
		width: 128px;
	}
	.title-column {
		width: calc((100% - 252px) * 348 / 1320);
	}
	.authors-column {
		width: calc((100% - 252px) * 326 / 1320);
	}
	.status-column {
		width: calc((100% - 252px) * 196 / 1320);
	}
	.genres-column {
		width: calc((100% - 252px) * 450 / 1320);
	}
	.actions-column {
		width: 124px;
	}
	th {
		height: 40px;
		padding: 0 12px 0 0;
		background: var(--musify-color-bg-raised);
		text-align: left;
		font-size: var(--musify-font-size-extra-small);
		line-height: var(--musify-line-height-medium);
		font-weight: 400;
	}
	th:first-child {
		padding-left: 64px;
		padding-right: 0;
	}
	.center {
		padding-right: 64px;
		text-align: center;
	}
	footer {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		min-height: 64px;
		padding: 0 16px;
	}
	.queue-summary {
		grid-column: 2;
		display: flex;
		align-items: center;
		gap: 12px;
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-label);
	}
	.ready {
		color: var(--musify-color-status-processed);
	}
	.pending {
		color: var(--musify-color-status-queued);
	}
	.queued {
		color: var(--musify-color-text-secondary);
	}
	footer :global(button) {
		grid-column: 3;
		justify-self: end;
		border-radius: var(--musify-radius-small);
	}
</style>
