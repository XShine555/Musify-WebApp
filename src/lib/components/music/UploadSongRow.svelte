<script lang="ts">
	import Icon from '@iconify/svelte';
	import addIcon from '@iconify-icons/material-symbols/add';
	import closeIcon from '@iconify-icons/material-symbols/close';

	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import Dropdown from '#lib/components/ui/Dropdown.svelte';
	import GenrePill from '#lib/components/music/GenrePill.svelte';
	import StatusBadge from '#lib/components/music/StatusBadge.svelte';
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
				><Icon icon={addIcon} width="14" height="14" /></button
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
					<Icon icon={addIcon} width="14" height="14" aria-hidden="true" />
				{/snippet}
			</Dropdown>
		</div></td
	>
	<td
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
			onclick={onDelete}><Icon icon={closeIcon} width="16" height="16" /></button
		></td
	>
</tr>

<style>
	tr {
		--musify-genre-pill-neutral-background: var(--musify-color-bg-on-raised);
		height: 72px;
	}
	td {
		box-sizing: border-box;
		height: 72px;
		padding: 0;
		border: 0;
		background: transparent;
		text-align: left;
	}
	td:first-child {
		padding-left: 32px;
	}
	td:nth-child(2) {
		padding-left: 12px;
	}
	td:nth-child(3),
	td:nth-child(4),
	td:nth-child(5) {
		padding-left: 16px;
		text-align: right;
	}
	td.center {
		padding-right: 48px;
		padding-left: 48px;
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
		width: 48px;
		height: 48px;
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
		height: 36px;
		overflow: hidden;
		border: 0;
		border-radius: var(--musify-radius-small);
		padding: 0 12px;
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
		display: flex;
		align-items: center;
		justify-content: flex-end;
		width: 100%;
		min-width: 0;
		gap: 8px;
	}
	.genre-list {
		display: flex;
		flex: 0 1 auto;
		align-items: center;
		min-width: 0;
		gap: 8px;
		overflow-x: auto;
	}
	.tags :global(.genre-pill[data-variant='neutral-rounded']) {
		padding-right: var(--musify-spacing-small);
	}
	.author {
		max-width: 100%;
		overflow: hidden;
		padding: 6px 12px;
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
		width: 32px;
		height: 32px;
		flex: 0 0 32px;
		padding: 0;
		background: transparent;
		color: var(--musify-color-icon-secondary);
	}
	.tags .icon-action {
		width: 20px;
		height: 20px;
		flex-basis: 20px;
	}
	button:focus-visible,
	input:focus-visible {
		outline: 2px solid var(--musify-color-accent-primary);
		outline-offset: 2px;
	}
	:global(.status[data-variant='plain']) {
		min-height: 32px;
		padding-top: 7px;
		padding-bottom: 7px;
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
			padding-left: clamp(12px, 2cqi, 32px);
		}
		td:nth-child(3),
		td:nth-child(4),
		td:nth-child(5) {
			padding-left: clamp(8px, 1cqi, 16px);
		}
		td.center {
			padding-right: clamp(0px, 2cqi, 24px);
			padding-left: clamp(0px, 2cqi, 24px);
		}
	}
	@container upload-table (max-width: 800px) {
		td.center {
			padding-right: 0;
			padding-left: 0;
		}
	}
</style>
