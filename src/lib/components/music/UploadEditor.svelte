<script lang="ts">
	import { onMount } from 'svelte';
	import { untrack } from 'svelte';

	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import { describeUploadFile } from '#lib/data/upload';
	import { genreDisplayName } from '#lib/data/genre-display';
	import type { Genre, GenreOption } from '#lib/data/upload';
	import type { UploadDraft } from '#lib/upload/controller.ts';

	type Props = {
		draft: UploadDraft;
		index: number;
		count: number;
		genres: readonly GenreOption[];
		busy: boolean;
		onClose: () => void;
		onChange: (changes: Pick<UploadDraft, 'title' | 'cover' | 'tags' | 'isExplicit'>) => void;
	};
	type DraftChanges = Pick<UploadDraft, 'title' | 'cover' | 'tags' | 'isExplicit'>;

	let { draft, index, count, genres, busy, onClose, onChange }: Props = $props();
	let title = $state(untrack(() => draft.title));
	let cover = $state<File | null>(untrack(() => draft.cover));
	let tags = $state<Genre[]>(untrack(() => [...draft.tags]));
	let isExplicit = $state(untrack(() => draft.isExplicit));
	let coverSrc = $state<string | undefined>();
	let previewUrl: string | undefined;
	let coverInput: HTMLInputElement;
	let titleInput: HTMLInputElement;

	function updateCoverPreview(file: File | null) {
		if (previewUrl) {
			URL.revokeObjectURL(previewUrl);
		}
		previewUrl = file ? URL.createObjectURL(file) : undefined;
		coverSrc = previewUrl;
	}

	onMount(() => {
		updateCoverPreview(cover);
		return () => {
			if (previewUrl) {
				URL.revokeObjectURL(previewUrl);
			}
		};
	});

	function chooseCover(event: Event) {
		const file = (event.currentTarget as HTMLInputElement).files?.[0];
		if (!file) {
			return;
		}

		try {
			describeUploadFile(file, 'picture');
			cover = file;
			updateCoverPreview(file);
			persistDraftChanges({ cover: file });
		} catch (failure) {
			window.alert(failure instanceof Error ? failure.message : 'Invalid cover.');
		}
		coverInput.value = '';
	}

	function canSelectGenre(option: GenreOption) {
		return (
			!tags.includes(option.genre) &&
			!option.incompatibleWith.some((genre) => tags.includes(genre)) &&
			!genres.some(
				(other) => tags.includes(other.genre) && other.incompatibleWith.includes(option.genre)
			)
		);
	}

	function addGenre(event: Event) {
		const select = event.currentTarget as HTMLSelectElement;
		const option = genres.find((option) => option.genre === select.value);
		if (option && canSelectGenre(option)) {
			tags = [...tags, option.genre];
			persistDraftChanges({ tags });
		}
		select.value = '';
	}

	function removeGenre(genre: Genre) {
		tags = tags.filter((tag) => tag !== genre);
		persistDraftChanges({ tags });
	}

	function toggleExplicit() {
		isExplicit = !isExplicit;
		persistDraftChanges({ isExplicit });
	}

	function updateTitle(event: Event) {
		title = (event.currentTarget as HTMLInputElement).value;
		persistDraftChanges({ title });
	}

	function persistDraftChanges(changes: Partial<DraftChanges> = {}) {
		titleInput.setCustomValidity('');

		try {
			onChange({ title, cover, tags, isExplicit, ...changes });
		} catch (failure) {
			titleInput.setCustomValidity(
				failure instanceof Error ? failure.message : 'Invalid song details.'
			);
			titleInput.reportValidity();
		}
	}

	function preventSubmit(event: SubmitEvent) {
		event.preventDefault();
	}
</script>

<form onsubmit={preventSubmit} aria-labelledby="song-editor-heading">
	<div class="heading">
		<div class="heading-row">
			<h2 id="song-editor-heading">Edit song</h2>
			<span>File {index + 1} of {count}</span>
		</div>
		<div class="heading-row">
			<p>Select a song from the table and complete its details.</p>
			<button type="button" disabled={busy} onclick={onClose}>Close</button>
		</div>
	</div>

	<input
		bind:this={coverInput}
		type="file"
		accept=".jpg,.jpeg,.png,.webp"
		aria-label="Choose cover"
		hidden
		onchange={chooseCover}
	/>
	<button
		class="cover-picker"
		type="button"
		aria-label="Add cover"
		disabled={busy}
		onclick={() => coverInput.click()}
		>{#if coverSrc}<CoverImage src={coverSrc} />{:else}Add cover{/if}</button
	>

	<div class="fields">
		<label class="field"
			><span>TITLE</span><input
				bind:this={titleInput}
				bind:value={title}
				aria-label="Song title"
				maxlength="200"
				disabled={busy}
				oninput={updateTitle}
			/></label
		>
		<div class="field">
			<span id="genres-label">GENRES</span>
			<div class="genres">
				{#each tags as genre (genre)}<button
						class="genre-pill"
						type="button"
						disabled={busy}
						aria-label={`Remove ${genreDisplayName(genre)} genre`}
						onclick={() => removeGenre(genre)}>{genreDisplayName(genre)}</button
					>{/each}
				<select
					aria-labelledby="genres-label"
					disabled={busy || !genres.some(canSelectGenre)}
					onchange={addGenre}
					value=""
					><option value="">+ Add</option>{#each genres as option (option.genre)}<option
							value={option.genre}
							disabled={!canSelectGenre(option)}>{genreDisplayName(option.genre)}</option
						>{/each}</select
				>
			</div>
		</div>
		<div class="field">
			<span>EXPLICIT CONTENT</span>
			<div class="explicit-setting">
				<p id="explicit-description">
					Specify whether the song contains explicit language or content.
				</p>
				<button
					class="switch"
					type="button"
					role="switch"
					aria-label="Explicit content"
					aria-describedby="explicit-description"
					aria-checked={isExplicit}
					title={isExplicit ? 'Yes' : 'No'}
					disabled={busy}
					onclick={toggleExplicit}><span></span></button
				>
			</div>
		</div>
	</div>
</form>

<style>
	* {
		box-sizing: border-box;
	}

	form {
		display: flex;
		flex-direction: column;
		align-items: center;
		align-self: flex-start;
		gap: var(--musify-spacing-medium);
		width: 500px;
		flex-shrink: 0;
		min-height: 562px;
		padding: var(--musify-spacing-large);
		border-radius: var(--musify-radius-large);
		background: var(--musify-color-bg-surface);
		box-shadow: -12px 8px 32px #00000059;
	}
	h2,
	p {
		margin: 0;
	}
	h2 {
		font-size: var(--musify-font-size-heading-medium);
		font-weight: 600;
		line-height: var(--musify-line-height-size28);
	}
	.heading {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
		width: 100%;
	}
	.heading-row {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: var(--musify-spacing-medium);
	}
	.heading-row p,
	.heading-row span,
	.heading-row button {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-label);
		line-height: var(--musify-line-height-heading-small);
	}
	button {
		padding: 0;
		border: 0;
		background: transparent;
		font: inherit;
		color: inherit;
	}
	.heading-row button {
		font-weight: 500;
	}
	.cover-picker {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 136px;
		height: 136px;
		overflow: hidden;
		border-radius: 10px;
		background: var(--musify-color-bg-image-placeholder);
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
	}
	.fields {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-medium);
		width: 400px;
	}
	.field {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
	}
	.field > span {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-caption);
		font-weight: 500;
		line-height: var(--musify-line-height-medium);
	}
	input {
		width: 100%;
		padding: var(--musify-spacing-small);
		border: 0;
		border-radius: 10px;
		background: var(--musify-color-bg-raised);
		color: var(--musify-color-text-primary);
		font: inherit;
		font-size: var(--musify-font-size-small);
		font-weight: 500;
		line-height: var(--musify-line-height-large);
	}
	.genres {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--musify-spacing-extra-small);
		min-height: 42px;
		padding: var(--musify-spacing-extra-small);
		border-radius: 10px;
		background: var(--musify-color-bg-raised);
	}
	.genre-pill {
		padding: var(--musify-spacing-extra-extra-small) var(--musify-spacing-extra-small);
		border-radius: var(--musify-radius-large);
		background: var(--musify-color-bg-elevated);
		color: var(--musify-color-accent-primary);
		font-size: var(--musify-font-size-label);
		font-weight: 400;
		line-height: var(--musify-line-height-heading-small);
	}
	select {
		appearance: none;
		border: 0;
		padding: 0;
		width: 48px;
		background: transparent;
		color: var(--musify-color-text-primary);
		font: inherit;
		font-size: var(--musify-font-size-small);
		font-weight: 500;
		line-height: var(--musify-line-height-large);
	}
	option {
		color: var(--musify-color-text-primary);
		background: var(--musify-color-bg-raised);
	}
	.explicit-setting {
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-small);
	}
	.explicit-setting p {
		flex: 1;
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-label);
		line-height: var(--musify-line-height-heading-small);
	}
	.switch {
		display: flex;
		align-items: center;
		width: 52px;
		height: 28px;
		padding: 3px;
		border-radius: 14px;
		background: var(--musify-color-border-subtle);
	}
	.switch span {
		width: 22px;
		height: 22px;
		border-radius: 11px;
		background: var(--musify-color-text-primary);
	}
</style>
