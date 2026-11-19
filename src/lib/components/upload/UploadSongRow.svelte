<script lang="ts">
	import Icon from '@iconify/svelte';
	import addIcon from '@iconify-icons/material-symbols/add';
	import closeIcon from '@iconify-icons/material-symbols/close';

	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import Dropdown from '#lib/components/ui/Dropdown.svelte';
	import GenrePill from '#lib/components/catalog/GenrePill.svelte';
	import StatusBadge from '#lib/components/catalog/StatusBadge.svelte';
	import { uploadStatus, type UploadDraft } from '#lib/upload/controller.ts';
	import { genreDisplayName } from '#lib/data/genre-display';
	import type { Genre, GenreOption } from '#lib/data/upload';

	type Changes = Pick<UploadDraft, 'title' | 'cover' | 'tags' | 'isExplicit'>;
	type Props = {
		draft: UploadDraft;
		genres: readonly GenreOption[];
		author: string;
		busy: boolean;
		onDelete: () => void;
		onChange: (changes: Changes) => void;
	};
	let { draft, genres, author, busy, onDelete, onChange }: Props = $props();
	let coverInput: HTMLInputElement;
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

	function saveChanges(changes: Partial<Changes>) {
		try {
			onChange({
				title: draft.title,
				cover: draft.cover,
				tags: draft.tags,
				isExplicit: draft.isExplicit,
				...changes
			});
		} catch (failure) {
			window.alert(failure instanceof Error ? failure.message : 'Invalid song details.');
		}
	}

	function canAddGenre(option: GenreOption) {
		return (
			!draft.tags.includes(option.genre) &&
			!option.incompatibleWith.some((genre) => draft.tags.includes(genre)) &&
			!genres.some(
				(other) => draft.tags.includes(other.genre) && other.incompatibleWith.includes(option.genre)
			)
		);
	}

	function addGenre(genre: string) {
		const option = genres.find((item) => item.genre === genre);
		if (option && canAddGenre(option)) {
			saveChanges({ tags: [...draft.tags, option.genre] });
		}
	}

	function removeGenre(genre: Genre) {
		saveChanges({ tags: draft.tags.filter((item) => item !== genre) });
	}

	const genreDropdownOptions = $derived(
		genres.map((option) => ({
			value: option.genre,
			label: genreDisplayName(option.genre),
			disabled: !canAddGenre(option)
		}))
	);
</script>

<tr>
	<td
		><input
			bind:this={coverInput}
			type="file"
			accept=".jpg,.jpeg,.png,.webp"
			aria-label={`Cover for ${draft.title}`}
			hidden
			onchange={(event) => {
				const file = event.currentTarget.files?.[0];
				if (file) {
					saveChanges({ cover: file });
				}

				coverInput.value = '';
			}}
		/><button
			class="cover"
			type="button"
			aria-label={`Change cover for ${draft.title}`}
			{disabled}
			onclick={() => coverInput.click()}><CoverImage src={draft.coverSrc} /></button
		></td
	>
	<td
		><input
			class="title-input"
			value={draft.title}
			aria-label={`Title for ${draft.audio.name}`}
			placeholder="Enter song title"
			maxlength="200"
			{disabled}
			oninput={(event) => saveChanges({ title: event.currentTarget.value })}
		/></td
	>
	<td
		><div class="tags">
			<span class="author">{author}</span><button
				class="icon-action"
				type="button"
				aria-label="Add author"
				disabled
				title="Additional authors are not supported by the API"
				><Icon class="small-action-icon" icon={addIcon} /></button
			>
		</div></td
	>
	<td
		><div class="tags">
			<div class="genre-list">
				{#each draft.tags as genre (genre)}<GenrePill
						label={genre}
						variant="neutral-rounded"
						{disabled}
						onRemove={() => removeGenre(genre)}
					/>{/each}
			</div>
			<Dropdown
				label={`Add genre to ${draft.title || draft.audio.name}`}
				variant="music"
				options={genreDropdownOptions}
				disabled={disabled || !genreDropdownOptions.some((option) => !option.disabled)}
				onSelect={addGenre}
			>
				{#snippet trigger()}
					<Icon class="small-action-icon" icon={addIcon} aria-hidden="true" />
				{/snippet}
			</Dropdown>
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
		><button
			class="icon-action"
			type="button"
			aria-label={`Remove ${draft.title || draft.audio.name}`}
			{disabled}
			onclick={onDelete}><Icon class="remove-icon" icon={closeIcon} /></button
		></td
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
		padding: 0;
		border: 0;
		background: transparent;
		text-align: left;
	}
	td:first-child {
		padding-left: var(--musify-spacing-extra-large);
	}
	td:nth-child(2) {
		padding-left: var(--musify-spacing-small);
	}
	td:nth-child(3),
	td:nth-child(4),
	td:nth-child(5) {
		padding-left: var(--musify-spacing-medium);
		text-align: right;
	}
	td.center {
		padding-right: var(--musify-spacing-extra-extra-large);
		padding-left: var(--musify-spacing-extra-extra-large);
		text-align: center;
	}
	tr:hover > td,
	tr:focus-within > td {
		background: var(--musify-color-bg-on-raised);
	}
	tr:hover > td:first-child,
	tr:focus-within > td:first-child {
		border-radius: var(--musify-radius-medium) 0 0 var(--musify-radius-medium);
	}
	tr:hover > td:last-child,
	tr:focus-within > td:last-child {
		border-radius: 0 var(--musify-radius-medium) var(--musify-radius-medium) 0;
	}
	button {
		border: 0;
		color: inherit;
		font: inherit;
		cursor: pointer;
	}
	button:disabled {
		cursor: default;
	}
	.cover {
		display: block;
		width: var(--musify-upload-review-cover-size, 48px);
		height: var(--musify-upload-review-cover-size, 48px);
		padding: 0;
		border-radius: var(--musify-radius-small);
		background: var(--musify-color-bg-image-placeholder);
		overflow: hidden;
	}
	tr:hover .cover {
		--musify-color-bg-image-placeholder: var(--musify-color-bg-row-hover-content);
	}
	tr:focus-within .cover {
		--musify-color-bg-image-placeholder: var(--musify-color-bg-row-hover-content);
	}
	.title-input {
		box-sizing: border-box;
		width: 100%;
		min-width: 0;
		height: var(--musify-upload-review-title-input-height, 36px);
		overflow: hidden;
		border: 0;
		border-radius: var(--musify-radius-small);
		padding: 0 var(--musify-spacing-small);
		background: var(--musify-color-bg-on-raised);
		color: var(--musify-color-text-primary);
		font: inherit;
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.title-input::placeholder {
		color: var(--musify-color-text-secondary);
	}
	tr:hover .title-input {
		background: var(--musify-color-bg-row-hover-content);
	}
	tr:focus-within .title-input {
		background: var(--musify-color-bg-row-hover-content);
	}
	.tags {
		--musify-genre-pill-neutral-padding-right: var(
			--musify-upload-review-genre-pill-neutral-padding-right,
			var(--musify-spacing-small)
		);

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
	tr:hover {
		--musify-genre-pill-neutral-background: var(--musify-color-bg-row-hover-content);
	}
	tr:hover .author {
		background: var(--musify-color-bg-row-hover-content);
	}
	tr:focus-within {
		--musify-genre-pill-neutral-background: var(--musify-color-bg-row-hover-content);
	}
	tr:focus-within .author {
		background: var(--musify-color-bg-row-hover-content);
	}
	.icon-action {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: var(--musify-upload-review-icon-action-size, 32px);
		height: var(--musify-upload-review-icon-action-size, 32px);
		flex: 0 0 var(--musify-upload-review-icon-action-size, 32px);
		padding: 0;
		background: transparent;
		color: var(--musify-color-icon-secondary);
	}
	.tags .icon-action {
		width: var(--musify-upload-review-inline-action-size, 20px);
		height: var(--musify-upload-review-inline-action-size, 20px);
		flex-basis: var(--musify-upload-review-inline-action-size, 20px);
	}
	:global(.small-action-icon) {
		width: var(--musify-upload-review-small-icon-size, 14px);
		height: var(--musify-upload-review-small-icon-size, 14px);
	}
	:global(.remove-icon) {
		width: var(--musify-upload-review-remove-icon-size, 16px);
		height: var(--musify-upload-review-remove-icon-size, 16px);
	}
	button:focus-visible,
	input:focus-visible {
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
	@container upload-table (max-width: 1600px) {
		td:first-child {
			padding-left: clamp(var(--musify-spacing-small), 2cqi, var(--musify-spacing-extra-large));
		}
		td:nth-child(3),
		td:nth-child(4),
		td:nth-child(5) {
			padding-left: clamp(var(--musify-spacing-extra-small), 1cqi, var(--musify-spacing-medium));
		}
		td.center {
			padding-right: clamp(0px, 2cqi, var(--musify-spacing-large));
			padding-left: clamp(0px, 2cqi, var(--musify-spacing-large));
		}
	}
	@container upload-table (max-width: 800px) {
		td.center {
			padding-right: 0;
			padding-left: 0;
		}
	}
</style>
