<script lang="ts">
	import Icon from '@iconify/svelte';
	import closeIcon from '@iconify-icons/material-symbols/close';

	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import GenrePill from '#lib/components/catalog/GenrePill.svelte';
	import StatusBadge from '#lib/components/catalog/StatusBadge.svelte';
	import { uploadStatus, type UploadDraft } from '#lib/upload/controller.ts';

	type Props = {
		draft: UploadDraft;
		author: string;
		busy: boolean;
		onEdit: () => void;
		onDelete: () => void;
	};
	let { draft, author, busy, onEdit, onDelete }: Props = $props();
	const status = $derived(uploadStatus(draft));
	const statusLabel = $derived(
		draft.stage === 'uploaded'
			? 'Uploaded'
			: draft.stage === 'uploading'
				? 'Processing'
				: draft.stage === 'failed'
					? 'Error'
					: !draft.title.trim()
						? 'Missing title'
						: !draft.cover
							? 'Missing cover'
							: !draft.tags.length
								? 'Missing genres'
								: 'Ready'
	);
	const disabled = $derived(
		busy || draft.stage === 'uploaded' || draft.stage === 'uploading' || draft.isCreationUncertain
	);
	const displayName = $derived(draft.title.trim() || draft.audio.name);

	// The whole row opens the editor; its own action buttons keep their behavior.
	function handleRowClick(event: MouseEvent) {
		if (disabled || (event.target instanceof Element && event.target.closest('button'))) {
			return;
		}

		onEdit();
	}

	function handleRowKeydown(event: KeyboardEvent) {
		if (disabled || event.target !== event.currentTarget) {
			return;
		}

		if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();
			onEdit();
		}
	}
</script>

<tr
	class:editable={!disabled}
	tabindex={disabled ? undefined : 0}
	aria-label={disabled ? undefined : `Edit ${displayName}`}
	onclick={handleRowClick}
	onkeydown={handleRowKeydown}
>
	<td>
		<span class="song-cell">
			<span class="cover"><CoverImage src={draft.coverSrc} /></span>
			{#if draft.title.trim()}
				<span class="title" title={draft.title}>{draft.title}</span>
			{:else}
				<span class="title missing" title={draft.audio.name}>Enter song title</span>
			{/if}
		</span>
	</td>
	<td><div class="tags"><span class="author">{author}</span></div></td>
	<td
		><div class="tags">
			<div class="genre-list">
				{#each draft.tags as genre (genre)}<GenrePill
						label={genre}
						variant="neutral-rounded"
					/>{/each}
			</div>
		</div></td
	>
	<td class="status-cell"
		><StatusBadge
			label={statusLabel}
			tone={draft.stage === 'failed'
				? 'error'
				: status.tone === 'incomplete'
					? 'pending'
					: status.tone === 'uploading'
						? 'processing'
						: 'ready'}
			variant="plain"
		/>{#if draft.error}<span class="sr-only" role="alert">{draft.error}</span>{/if}</td
	>
	<td class="center"
		><div class="actions">
			<button
				class="icon-action"
				type="button"
				aria-label={`Remove ${displayName}`}
				{disabled}
				onclick={onDelete}><Icon class="remove-icon" icon={closeIcon} /></button
			>
		</div></td
	>
</tr>

<style>
	tr {
		--musify-genre-pill-neutral-background: var(--musify-color-bg-on-raised);
		height: var(--musify-upload-review-row-height, 72px);
	}
	td {
		box-sizing: border-box;
		height: var(--musify-upload-review-row-height, 72px);
		padding: 0 var(--musify-spacing-medium);
		border: 0;
		background: var(--musify-color-bg-raised);
		text-align: right;
	}
	td:first-child {
		border-radius: var(--musify-radius-medium) 0 0 var(--musify-radius-medium);
		text-align: left;
	}
	td:last-child {
		border-radius: 0 var(--musify-radius-medium) var(--musify-radius-medium) 0;
	}
	td.center {
		text-align: center;
	}
	.song-cell {
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-small);
		min-width: 0;
	}
	tr:hover > td,
	tr:focus-within > td {
		background: var(--musify-color-bg-hover);
	}
	tr.editable {
		cursor: pointer;
	}
	tr.editable:focus-visible {
		outline: var(--musify-focus-ring-width) solid var(--musify-color-accent-primary);
		outline-offset: calc(var(--musify-focus-ring-width) * -1);
	}
	button {
		border: 0;
		color: inherit;
		font: inherit;
		cursor: pointer;
	}
	button:disabled {
		cursor: default;
		opacity: 0.5;
	}
	.cover {
		display: block;
		flex: 0 0 var(--musify-upload-review-cover-size, 48px);
		width: var(--musify-upload-review-cover-size, 48px);
		height: var(--musify-upload-review-cover-size, 48px);
		border-radius: var(--musify-radius-small);
		background: var(--musify-color-bg-image-placeholder);
		overflow: hidden;
	}
	.title {
		display: block;
		overflow: hidden;
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-small);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-large);
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.title.missing {
		color: var(--musify-color-text-secondary);
		font-weight: var(--musify-font-weight-regular);
	}
	.tags {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		width: 100%;
		min-width: 0;
		gap: var(--musify-spacing-extra-small);
	}
	.status-cell {
		--musify-status-badge-plain-min-height: var(--musify-upload-review-status-min-height, 32px);
		--musify-status-badge-plain-padding-block: var(--musify-spacing-badge-vertical);
	}
	.genre-list {
		display: flex;
		flex: 0 1 auto;
		align-items: center;
		min-width: 0;
		gap: var(--musify-spacing-extra-small);
		overflow-x: auto;
	}
	.author {
		max-width: 100%;
		overflow: hidden;
		padding: var(--musify-upload-chip-padding-block, 6px) var(--musify-spacing-small);
		border-radius: var(--musify-radius-fully-rounded);
		background: var(--musify-color-bg-on-raised);
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	/* Like the music table, row actions appear on hover or keyboard focus and keep their space. */
	.actions {
		display: flex;
		justify-content: center;
		gap: var(--musify-spacing-extra-small);
		opacity: 0;
	}
	tr:hover .actions,
	tr:focus-within .actions {
		opacity: 1;
	}
	@media (hover: none) {
		.actions {
			opacity: 1;
		}
	}
	.icon-action {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: var(--musify-upload-review-icon-action-size, 32px);
		height: var(--musify-upload-review-icon-action-size, 32px);
		flex: 0 0 var(--musify-upload-review-icon-action-size, 32px);
		padding: 0;
		border-radius: var(--musify-radius-fully-rounded);
		background: transparent;
		color: var(--musify-color-icon-secondary);
	}
	.icon-action:not(:disabled):hover {
		background: var(--musify-color-bg-on-raised);
	}
	:global(.remove-icon) {
		width: var(--musify-upload-review-remove-icon-size, 16px);
		height: var(--musify-upload-review-remove-icon-size, 16px);
	}
	button:focus-visible {
		outline: var(--musify-focus-ring-width) solid var(--musify-color-accent-primary);
		outline-offset: var(--musify-focus-ring-offset);
	}
	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}
</style>
