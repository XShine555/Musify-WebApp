<script lang="ts">
	import Icon from '@iconify/svelte';
	import closeIcon from '@iconify-icons/material-symbols/close';

	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import StatusBadge from '#lib/components/catalog/StatusBadge.svelte';
	import { genreDisplayName } from '#lib/data/genre-display';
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
	const genreNames = $derived(draft.tags.map(genreDisplayName).join(', '));

	// The remove button has its own action.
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
	<td class="cover-cell"><span class="cover"><CoverImage src={draft.coverSrc} /></span></td>
	<td class="title-cell">
		<span class="metadata" title={displayName}>{displayName}</span>
	</td>
	<td><span class="metadata" title={author}>{author}</span></td>
	<td>
		<span class="metadata" title={genreNames || undefined}>{genreNames || '-'}</span>
	</td>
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
	td {
		text-align: right;
	}
	td.cover-cell {
		padding-inline-end: 0;
		text-align: left;
	}
	td.title-cell {
		padding-inline-start: 0;
		color: var(--musify-color-text-primary);
		text-align: left;
		font-size: var(--musify-font-size-small);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-large);
	}
	td.center {
		text-align: center;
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
		width: var(--musify-data-table-cover-size);
		height: var(--musify-data-table-cover-size);
		border-radius: var(--musify-radius-small);
		background: var(--musify-color-bg-image-placeholder);
		overflow: hidden;
	}
	.metadata {
		display: block;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.status-cell {
		--musify-status-badge-plain-min-height: var(--musify-upload-review-status-min-height, 32px);
		--musify-status-badge-plain-padding-block: var(--musify-spacing-badge-vertical);
	}
	/* Like the music table, row actions appear on hover or keyboard focus and keep their space. */
	.actions {
		display: flex;
		justify-content: center;
		gap: var(--musify-spacing-extra-small);
		opacity: 0;
	}
	tr:hover .actions,
	tr:is(:focus-visible, :has(:focus-visible)) .actions {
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
