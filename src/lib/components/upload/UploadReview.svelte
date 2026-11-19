<script lang="ts">
	import { tick } from 'svelte';
	import Icon from '@iconify/svelte';
	import chevronRightRoundedIcon from '@iconify-icons/material-symbols/chevron-right-rounded';

	import Button from '#lib/components/ui/Button.svelte';
	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import UploadEditor from '#lib/components/upload/UploadEditor.svelte';
	import UploadSongRow from '#lib/components/upload/UploadSongRow.svelte';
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
	let deleteConfirmationDialog = $state<HTMLDialogElement>();
	let keepFileButton = $state<HTMLButtonElement>();
	let mobileFileList = $state<HTMLDivElement>();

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

	$effect(() => {
		if (!deleteConfirmationDraft) {
			return;
		}

		let isActive = true;
		let returnFocusTarget: HTMLElement | null = null;
		void tick().then(() => {
			if (!isActive || !deleteConfirmationDialog?.isConnected) {
				return;
			}

			const activeElement = document.activeElement;
			returnFocusTarget = activeElement instanceof HTMLElement ? activeElement : null;
			deleteConfirmationDialog.showModal();
			keepFileButton?.focus();
		});

		return () => {
			isActive = false;
			if (deleteConfirmationDialog?.open) {
				deleteConfirmationDialog.close();
			}

			void tick().then(() => {
				if (returnFocusTarget?.isConnected) {
					returnFocusTarget.focus();
				}
			});
		};
	});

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
		if (selectedMobileDraft && !busy) {
			deleteConfirmationDraft = selectedMobileDraft;
		}
	}

	async function confirmFileRemoval() {
		if (!deleteConfirmationDraft || busy) {
			return;
		}

		const removedDraftIndex = selectedMobileIndex;
		onDelete(deleteConfirmationDraft.id);
		selectedMobileDraftId = null;
		deleteConfirmationDraft = null;

		await tick();
		const remainingRows = Array.from(
			mobileFileList?.querySelectorAll<HTMLButtonElement>('.mobile-file-row') ?? []
		);
		const nextEnabledRow =
			remainingRows.slice(removedDraftIndex).find((row) => !row.disabled) ??
			remainingRows
				.slice(0, removedDraftIndex)
				.reverse()
				.find((row) => !row.disabled);
		(nextEnabledRow ?? mobileFileList)?.focus();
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
				<Icon class="back-icon" icon={chevronRightRoundedIcon} aria-hidden="true" />
			</button>
			<div>
				<h1>Review files</h1>
				<p>{reviewSummary}</p>
			</div>
		</header>

		<div bind:this={mobileFileList} class="mobile-file-list" tabindex="-1">
			{#each drafts as draft (draft.id)}
				<button
					class="mobile-file-row"
					data-draft-id={draft.id}
					type="button"
					disabled={busy || draft.stage === 'uploaded'}
					aria-label={`Edit ${draft.title || draft.audio.name}, ${fileStatus(draft)}`}
					onclick={() => openMobileEditor(draft.id)}
				>
					<span class="mobile-cover" aria-hidden="true">
						<CoverImage src={draft.coverSrc} />
					</span>
					<span class="file-details">
						<span class="file-title">{draft.title.trim() || 'Enter song title'}</span>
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
	<dialog
		bind:this={deleteConfirmationDialog}
		class="mobile-delete-overlay"
		aria-labelledby="remove-title"
		oncancel={(event) => {
			event.preventDefault();
			if (!busy) {
				deleteConfirmationDraft = null;
			}
		}}
	>
		<section class="delete-confirmation">
			<h2 id="remove-title">Remove this file?</h2>
			<p>
				{deleteConfirmationDraft.title || deleteConfirmationDraft.audio.name}
			</p>
			<p>Remove it from this upload.</p>
			<button class="confirm-remove" type="button" disabled={busy} onclick={confirmFileRemoval}
				>Remove file</button
			>
			<button
				bind:this={keepFileButton}
				class="keep-file"
				type="button"
				onclick={() => (deleteConfirmationDraft = null)}>Keep file</button
			>
		</section>
	</dialog>
{/if}

<style>
	* {
		box-sizing: border-box;
	}
	.batch-review {
		--musify-upload-review-row-height: 72px;
		--musify-upload-review-table-header-height: 40px;
		--musify-upload-review-cover-size: 48px;
		--musify-upload-review-title-input-height: 36px;
		--musify-upload-review-icon-action-size: 32px;
		--musify-upload-review-inline-action-size: 20px;
		--musify-upload-review-status-min-height: 32px;
		--musify-upload-review-mobile-header-height: 60px;
		--musify-upload-review-mobile-back-size: 48px;
		--musify-upload-review-mobile-row-height: 64px;
		--musify-upload-review-mobile-action-height: 48px;
		--musify-upload-review-delete-sheet-min-height: 276px;
		--musify-upload-review-icon-size: 24px;
		--musify-upload-review-small-icon-size: 14px;
		--musify-upload-review-remove-icon-size: 16px;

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
		height: var(--musify-upload-review-table-header-height);
		padding: 0;
		background: transparent;
		text-align: left;
		font-size: var(--musify-font-size-label);
		line-height: var(--musify-line-height-heading-small);
		font-weight: var(--musify-font-weight-medium);
	}
	th:first-child {
		padding-left: var(--musify-spacing-extra-large);
	}
	th:nth-child(2) {
		padding-left: var(--musify-spacing-small);
	}
	th:nth-child(3),
	th:nth-child(4),
	th:nth-child(5) {
		padding-left: var(--musify-spacing-medium);
		text-align: right;
	}
	.center {
		padding-right: var(--musify-spacing-extra-extra-large);
		padding-left: var(--musify-spacing-extra-extra-large);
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
		box-sizing: border-box;
		position: fixed;
		inset: 0;
		z-index: 120;
		display: flex;
		width: auto;
		max-width: none;
		height: auto;
		max-height: none;
		align-items: flex-end;
		margin: 0;
		padding: 0 var(--musify-spacing-large) var(--musify-spacing-extra-large);
		border: 0;
		background: transparent;
		color: var(--musify-color-text-primary);
	}
	.mobile-delete-overlay:not([open]) {
		display: none;
	}
	.mobile-delete-overlay::backdrop {
		background: var(--musify-modal-backdrop);
		backdrop-filter: blur(3px);
	}
	.delete-confirmation {
		box-sizing: border-box;
		display: flex;
		width: 100%;
		min-height: var(--musify-upload-review-delete-sheet-min-height);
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
		font-weight: var(--musify-font-weight-semi-bold);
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
		min-height: var(--musify-upload-review-mobile-action-height);
		border: 0;
		border-radius: var(--musify-radius-fully-rounded);
		font: inherit;
		font-size: var(--musify-font-size-label);
		font-weight: var(--musify-font-weight-medium);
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
		outline: var(--musify-focus-ring-width) solid var(--musify-color-accent-primary);
		outline-offset: var(--musify-focus-ring-offset);
	}
	@container upload-table (max-width: 1600px) {
		table {
			min-width: 100%;
		}
		th:first-child {
			padding-left: clamp(var(--musify-spacing-small), 2cqi, var(--musify-spacing-extra-large));
		}
		th:nth-child(3),
		th:nth-child(4),
		th:nth-child(5) {
			padding-left: clamp(var(--musify-spacing-extra-small), 1cqi, var(--musify-spacing-medium));
		}
		.center {
			padding-right: clamp(0px, 2cqi, var(--musify-spacing-large));
			padding-left: clamp(0px, 2cqi, var(--musify-spacing-large));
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
			padding: var(--musify-spacing-large) var(--musify-spacing-large)
				var(--musify-spacing-extra-large);
			color: var(--musify-color-text-primary);
		}
		.mobile-editor {
			display: block;
		}
		.mobile-header {
			display: flex;
			flex: 0 0 var(--musify-upload-review-mobile-header-height);
			align-items: center;
			gap: var(--musify-spacing-small);
		}
		.mobile-header .back {
			display: grid;
			flex: 0 0 var(--musify-upload-review-mobile-back-size);
			place-items: center;
			width: var(--musify-upload-review-mobile-back-size);
			height: var(--musify-upload-review-mobile-back-size);
			padding: 0;
			border: 0;
			border-radius: var(--musify-radius-fully-rounded);
			background: transparent;
			color: var(--musify-color-icon-secondary);
		}
		.mobile-header :global(.back-icon) {
			width: var(--musify-upload-review-icon-size);
			height: var(--musify-upload-review-icon-size);
			transform: rotate(180deg);
		}
		.mobile-header .back:hover {
			background: var(--musify-color-bg-surface);
		}
		.mobile-header h1,
		.mobile-header p {
			margin: 0;
		}
		.mobile-header h1 {
			font-size: var(--musify-font-size-heading-large);
			font-weight: var(--musify-font-weight-semi-bold);
			line-height: var(--musify-line-height-page-title);
		}
		.mobile-header p {
			margin-top: var(--musify-spacing-extra-small);
			color: var(--musify-color-text-secondary);
			font-size: var(--musify-font-size-label);
			line-height: var(--musify-line-height-heading-small);
		}
		.mobile-file-list {
			display: flex;
			flex: 0 0 auto;
			flex-direction: column;
			gap: var(--musify-spacing-extra-small);
			min-height: max-content;
			overflow: visible;
		}
		.mobile-file-row {
			box-sizing: border-box;
			display: flex;
			flex: 0 0 var(--musify-upload-review-mobile-row-height);
			align-items: center;
			gap: var(--musify-spacing-small);
			width: 100%;
			padding: var(--musify-spacing-extra-small) var(--musify-spacing-small);
			border: 0;
			border-radius: var(--musify-radius-medium);
			background: var(--musify-color-bg-surface);
			color: var(--musify-color-text-primary);
			font: inherit;
			text-align: left;
		}
		.mobile-cover {
			display: flex;
			flex: 0 0 var(--musify-upload-review-cover-size);
			width: var(--musify-upload-review-cover-size);
			height: var(--musify-upload-review-cover-size);
			overflow: hidden;
			border-radius: var(--musify-radius-small);
			background: var(--musify-color-bg-raised);
		}
		.file-details {
			display: flex;
			min-width: 0;
			flex: 1;
			flex-direction: column;
			gap: var(--musify-spacing-extra-extra-small);
		}
		.file-title,
		.file-status {
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}
		.file-title {
			font-size: var(--musify-font-size-small);
			font-weight: var(--musify-font-weight-medium);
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
			--musify-button-width: 100%;
			--musify-button-min-height: var(--musify-upload-review-mobile-action-height);
			--musify-button-padding-block: 0px;
			--musify-button-padding-inline: var(--musify-spacing-medium);

			display: grid;
			flex: 0 0 var(--musify-upload-review-mobile-action-height);
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			gap: var(--musify-spacing-small);
		}
		.mobile-delete-overlay {
			z-index: 120;
		}
	}
</style>
