<script lang="ts">
	import Icon from '@iconify/svelte';
	import chevronRightRoundedIcon from '@iconify-icons/material-symbols/chevron-right-rounded';

	import Button from '#lib/components/ui/Button.svelte';
	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import UploadEditor from '#lib/components/music/UploadEditor.svelte';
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
		onAddFiles: () => void;
		onBack: () => void;
	};
	let {
		drafts,
		genres,
		author,
		busy,
		canUpload,
		onDelete,
		onChange,
		onUpload,
		onAddFiles,
		onBack
	}: Props = $props();
	let selectedMobileDraftId = $state<string | null>(null);
	let deleteConfirmationDraft = $state<UploadDraft | null>(null);
	const selectedMobileDraft = $derived(
		drafts.find((draft) => draft.id === selectedMobileDraftId) ?? null
	);
	const selectedMobileIndex = $derived(
		drafts.findIndex((draft) => draft.id === selectedMobileDraftId)
	);
	const readyCount = $derived(drafts.filter(isDraftReady).length);
	const toFixCount = $derived(
		drafts.filter(
			(draft) => draft.stage === 'failed' || (draft.stage === 'draft' && !isDraftReady(draft))
		).length
	);
	const processingCount = $derived(drafts.filter((draft) => draft.stage === 'uploading').length);
	const reviewSummary = $derived(
		`${drafts.length} ${drafts.length === 1 ? 'file' : 'files'} · ${readyCount} ready · ${toFixCount} to fix · ${processingCount} processing`
	);

	function fileStatus(draft: UploadDraft) {
		if (draft.stage === 'uploaded') {
			return 'Uploaded';
		}
		if (draft.stage === 'uploading') {
			return 'Processing';
		}
		if (draft.stage === 'failed') {
			return 'Error';
		}
		if (!draft.title.trim()) {
			return 'Missing title';
		}
		if (!draft.cover) {
			return 'Missing cover';
		}
		if (!draft.tags.length) {
			return 'Missing genres';
		}

		return 'Ready';
	}

	function openMobileEditor(draftId: string) {
		if (!busy) {
			selectedMobileDraftId = draftId;
		}
	}

	function requestFileRemoval() {
		if (selectedMobileDraft) {
			deleteConfirmationDraft = selectedMobileDraft;
		}
	}

	function confirmFileRemoval() {
		if (!deleteConfirmationDraft) {
			return;
		}

		onDelete(deleteConfirmationDraft.id);
		selectedMobileDraftId = null;
		deleteConfirmationDraft = null;
	}
</script>

<div class="batch-review">
	<section class="table-panel" aria-label="Files to upload">
		<div class="table-scroll">
			<table>
				<colgroup>
					<col class="cover-column" />
					<col class="title-column" />
					<col class="authors-column" />
					<col class="genres-column" />
					<col class="status-column" />
					<col class="actions-column" />
				</colgroup>
				<thead>
					<tr>
						<th>Cover</th>
						<th>Song title</th>
						<th>Authors</th>
						<th>Genres</th>
						<th>Status</th>
						<th class="center">Actions</th>
					</tr>
				</thead>
				<tbody>
					{#each drafts as draft (draft.id)}
						<UploadSongRow
							{draft}
							{genres}
							{author}
							{busy}
							onDelete={() => onDelete(draft.id)}
							onChange={(changes) => onChange(draft.id, changes)}
						/>
					{/each}
				</tbody>
			</table>
		</div>
	</section>

	<section class="mobile-review" aria-label="Review uploaded files">
		<header class="mobile-header">
			<button class="back" type="button" aria-label="Back to Music" onclick={onBack}>
				<Icon icon={chevronRightRoundedIcon} width="24" height="24" aria-hidden="true" />
			</button>
			<div>
				<h1>Review files</h1>
				<p>{reviewSummary}</p>
			</div>
		</header>

		<div class="mobile-file-list">
			{#each drafts as draft (draft.id)}
				<button
					class="mobile-file-row"
					type="button"
					disabled={busy || draft.stage === 'uploaded'}
					aria-label={`Edit ${draft.title || draft.audio.name}, ${fileStatus(draft)}`}
					onclick={() => openMobileEditor(draft.id)}
				>
					<span class="mobile-cover" aria-hidden="true">
						<CoverImage src={draft.coverSrc} />
					</span>
					<span class="file-details">
						<span class="file-title">{draft.title.trim() || 'Enter song title…'}</span>
						<span class="file-status" data-status={fileStatus(draft)}>{fileStatus(draft)}</span>
					</span>
				</button>
			{/each}
		</div>

		<div class="mobile-actions">
			<Button
				label="Add more files"
				variant="secondary"
				size="large"
				disabled={busy}
				onclick={onAddFiles}
			/>
			<Button
				label={`Upload ${readyCount} ready`}
				size="large"
				disabled={!canUpload}
				onclick={onUpload}
			/>
		</div>
	</section>
</div>

{#if selectedMobileDraft}
	<div class="mobile-editor">
		<UploadEditor
			draft={selectedMobileDraft}
			{author}
			index={Math.max(0, selectedMobileIndex)}
			count={drafts.length}
			{genres}
			{busy}
			onClose={() => (selectedMobileDraftId = null)}
			onDelete={requestFileRemoval}
			onChange={(changes) => onChange(selectedMobileDraft.id, changes)}
		/>
	</div>
{/if}

{#if deleteConfirmationDraft}
	<div class="mobile-delete-overlay" role="dialog" aria-modal="true" aria-labelledby="remove-title">
		<section class="delete-confirmation">
			<h2 id="remove-title">Remove this file?</h2>
			<p>
				{deleteConfirmationDraft.title || deleteConfirmationDraft.audio.name}
			</p>
			<p>Remove it from this upload.</p>
			<button class="confirm-remove" type="button" onclick={confirmFileRemoval}>Remove file</button>
			<button class="keep-file" type="button" onclick={() => (deleteConfirmationDraft = null)}
				>Keep file</button
			>
		</section>
	</div>
{/if}

<style>
	* {
		box-sizing: border-box;
	}
	.batch-review {
		display: flex;
		flex: 0 0 auto;
		min-width: 0;
		min-height: auto;
		width: 100%;
	}
	.table-panel {
		display: flex;
		flex: 1 0 0;
		flex-direction: column;
		min-width: 0;
		min-height: auto;
		width: 100%;
		overflow: visible;
		container: upload-table / inline-size;
		border-radius: var(--musify-radius-large);
		background: var(--musify-color-bg-raised);
		padding: var(--musify-spacing-small) var(--musify-spacing-small) var(--musify-spacing-large);
	}
	.table-scroll {
		align-self: stretch;
		min-width: 0;
		flex: 0 0 auto;
		min-height: auto;
		overflow: visible;
	}
	table {
		width: 100%;
		min-width: 0;
		border-collapse: separate;
		border-spacing: 0 var(--musify-spacing-extra-small);
		table-layout: fixed;
		font-size: var(--musify-font-size-label);
		line-height: var(--musify-line-height-heading-small);
		color: var(--musify-color-text-secondary);
	}
	.cover-column {
		width: 7.98%;
	}
	.title-column {
		width: 26.04%;
	}
	.authors-column {
		width: 20%;
	}
	.genres-column {
		width: 24%;
	}
	.status-column {
		width: 14%;
	}
	.actions-column {
		width: 7.98%;
	}
	th {
		height: 40px;
		padding: 0;
		background: transparent;
		text-align: left;
		font-size: var(--musify-font-size-label);
		line-height: var(--musify-line-height-heading-small);
		font-weight: 500;
	}
	th:first-child {
		padding-left: 32px;
	}
	th:nth-child(2) {
		padding-left: 12px;
	}
	th:nth-child(3),
	th:nth-child(4),
	th:nth-child(5) {
		padding-left: 16px;
		text-align: right;
	}
	.center {
		padding-right: 48px;
		padding-left: 48px;
		text-align: center;
		visibility: hidden;
	}
	.mobile-review {
		display: none;
	}
	.mobile-editor {
		display: none;
	}
	.mobile-delete-overlay {
		position: fixed;
		inset: 0;
		z-index: 120;
		display: flex;
		align-items: flex-end;
		padding: 0 24px 32px;
		background: var(--musify-modal-backdrop);
		backdrop-filter: blur(3px);
		color: var(--musify-color-text-primary);
	}
	.delete-confirmation {
		box-sizing: border-box;
		display: flex;
		width: 100%;
		min-height: 276px;
		flex-direction: column;
		align-items: center;
		gap: var(--musify-spacing-medium);
		padding: var(--musify-spacing-large);
		border-radius: var(--musify-radius-large);
		background: var(--musify-color-bg-surface);
		text-align: center;
	}
	.delete-confirmation h2,
	.delete-confirmation p {
		margin: 0;
	}
	.delete-confirmation h2 {
		font-size: var(--musify-font-size-heading-medium);
		font-weight: 600;
		line-height: var(--musify-line-height-size28);
	}
	.delete-confirmation p {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
	}
	.confirm-remove,
	.keep-file {
		width: 100%;
		min-height: 48px;
		border: 0;
		border-radius: var(--musify-radius-fully-rounded);
		font: inherit;
		font-size: var(--musify-font-size-label);
		font-weight: 500;
		cursor: pointer;
	}
	.confirm-remove {
		background: var(--musify-color-status-error);
		color: var(--musify-neutral-950);
	}
	.keep-file {
		background: var(--musify-color-bg-raised);
		color: var(--musify-color-text-primary);
	}
	button:focus-visible {
		outline: 2px solid var(--musify-color-accent-primary);
		outline-offset: 2px;
	}
	@container upload-table (max-width: 1600px) {
		table {
			min-width: 100%;
		}
		th:first-child {
			padding-left: clamp(12px, 2cqi, 32px);
		}
		th:nth-child(3),
		th:nth-child(4),
		th:nth-child(5) {
			padding-left: clamp(8px, 1cqi, 16px);
		}
		.center {
			padding-right: clamp(0px, 2cqi, 24px);
			padding-left: clamp(0px, 2cqi, 24px);
		}
	}
	@container upload-table (max-width: 800px) {
		.cover-column {
			width: 10%;
		}
		.title-column {
			width: 24%;
		}
		.authors-column {
			width: 18%;
		}
		.genres-column {
			width: 22%;
		}
		.status-column {
			width: 18%;
		}
		.actions-column {
			width: 8%;
		}
		.center {
			padding-right: 0;
			padding-left: 0;
		}
	}
	@container application (max-width: 1024px) {
		.batch-review {
			position: fixed;
			inset: 0;
			z-index: 100;
			display: block;
			overflow: auto;
			background: var(--musify-color-bg-base);
		}
		.table-panel {
			display: none;
		}
		.mobile-review {
			box-sizing: border-box;
			display: flex;
			width: 100%;
			min-height: 100%;
			flex-direction: column;
			gap: var(--musify-spacing-medium);
			padding: 24px 24px 32px;
			color: var(--musify-color-text-primary);
		}
		.mobile-editor {
			display: block;
		}
		.mobile-header {
			display: flex;
			flex: 0 0 60px;
			align-items: center;
			gap: var(--musify-spacing-small);
		}
		.mobile-header .back {
			display: grid;
			flex: 0 0 48px;
			place-items: center;
			width: 48px;
			height: 48px;
			padding: 0;
			border: 0;
			border-radius: var(--musify-radius-fully-rounded);
			background: transparent;
			color: var(--musify-color-icon-secondary);
		}
		.mobile-header .back:hover {
			background: var(--musify-color-bg-surface);
		}
		.mobile-header .back :global(svg) {
			transform: rotate(180deg);
		}
		.mobile-header h1,
		.mobile-header p {
			margin: 0;
		}
		.mobile-header h1 {
			font-size: var(--musify-font-size-heading-large);
			font-weight: 600;
			line-height: var(--musify-line-height-page-title);
		}
		.mobile-header p {
			margin-top: 8px;
			color: var(--musify-color-text-secondary);
			font-size: var(--musify-font-size-label);
			line-height: var(--musify-line-height-heading-small);
		}
		.mobile-file-list {
			display: flex;
			flex: 0 0 auto;
			flex-direction: column;
			gap: 8px;
			min-height: max-content;
			overflow: visible;
		}
		.mobile-file-row {
			box-sizing: border-box;
			display: flex;
			flex: 0 0 64px;
			align-items: center;
			gap: var(--musify-spacing-small);
			width: 100%;
			padding: 8px 12px;
			border: 0;
			border-radius: var(--musify-radius-medium);
			background: var(--musify-color-bg-surface);
			color: var(--musify-color-text-primary);
			font: inherit;
			text-align: left;
		}
		.mobile-cover {
			display: flex;
			flex: 0 0 48px;
			width: 48px;
			height: 48px;
			overflow: hidden;
			border-radius: var(--musify-radius-small);
			background: var(--musify-color-bg-raised);
		}
		.file-details {
			display: flex;
			min-width: 0;
			flex: 1;
			flex-direction: column;
			gap: 4px;
		}
		.file-title,
		.file-status {
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}
		.file-title {
			font-size: var(--musify-font-size-small);
			font-weight: 500;
			line-height: var(--musify-line-height-large);
		}
		.file-status {
			color: var(--musify-color-text-secondary);
			font-size: var(--musify-font-size-extra-small);
			line-height: var(--musify-line-height-heading-small);
		}
		.file-status[data-status='Ready'] {
			color: var(--musify-color-status-processed);
		}
		.file-status[data-status='Error'] {
			color: var(--musify-color-status-error);
		}
		.mobile-actions {
			display: grid;
			flex: 0 0 48px;
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			gap: var(--musify-spacing-small);
		}
		.mobile-actions :global(button) {
			width: 100%;
			min-height: 48px;
			padding: 0 var(--musify-spacing-medium);
		}
		.mobile-delete-overlay {
			z-index: 120;
		}
	}
</style>
