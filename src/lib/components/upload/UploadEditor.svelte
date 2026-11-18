<script lang="ts">
	import { onMount, untrack } from 'svelte';

	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import GenrePill from '#lib/components/catalog/GenrePill.svelte';
	import { describeUploadFile } from '#lib/data/upload';
	import { genreDisplayName } from '#lib/data/genre-display';
	import type { Genre, GenreOption } from '#lib/data/upload';
	import type { UploadDraft } from '#lib/upload/controller.ts';

	type Props = {
		draft: UploadDraft;
		author: string;
		index: number;
		count: number;
		genres: readonly GenreOption[];
		busy: boolean;
		onClose: () => void;
		onDelete: () => void;
		onChange: (changes: Pick<UploadDraft, 'title' | 'cover' | 'tags' | 'isExplicit'>) => void;
	};
	let { draft, author, index, count, genres, busy, onClose, onDelete, onChange }: Props = $props();
	let title = $state(untrack(() => draft.title));
	let cover = $state<File | null>(untrack(() => draft.cover));
	let tags = $state<Genre[]>(untrack(() => [...draft.tags]));
	let isExplicit = $state(untrack(() => draft.isExplicit));
	let coverSrc = $state(untrack(() => draft.coverSrc));
	let previewUrl: string | undefined;
	let coverInput: HTMLInputElement;
	let titleInput: HTMLInputElement;

	function updateCoverPreview(file: File | null) {
		if (previewUrl) {
			URL.revokeObjectURL(previewUrl);
		}

		previewUrl = file ? URL.createObjectURL(file) : undefined;
		coverSrc = previewUrl ?? draft.coverSrc;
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
		}

		select.value = '';
	}

	function removeGenre(genre: Genre) {
		tags = tags.filter((tag) => tag !== genre);
	}

	function toggleExplicit() {
		isExplicit = !isExplicit;
	}

	function updateTitle(event: Event) {
		title = (event.currentTarget as HTMLInputElement).value;
	}

	function saveChanges(event: SubmitEvent) {
		event.preventDefault();
		titleInput.setCustomValidity('');

		try {
			onChange({ title, cover, tags, isExplicit });
			onClose();
		} catch (failure) {
			titleInput.setCustomValidity(
				failure instanceof Error ? failure.message : 'Invalid song details.'
			);
			titleInput.reportValidity();
		}
	}
</script>

<form onsubmit={saveChanges} aria-label="Edit uploaded song">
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
	<header class="mobile-heading">
		<button type="button" onclick={onClose}>Cancel</button>
		<h2 id="mobile-file-details-heading">File details</h2>
		<span aria-hidden="true"></span>
	</header>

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
			><span>Song title</span><input
				bind:this={titleInput}
				bind:value={title}
				aria-label="Song title"
				maxlength="200"
				disabled={busy}
				oninput={updateTitle}
			/></label
		>
		<div class="field mobile-artists">
			<span>Artists</span>
			<div class="artist-control">
				<span>{author}</span>
				<button type="button" disabled title="Additional artists are not supported by the API">
					+ Add
				</button>
			</div>
		</div>
		<div class="field">
			<span id="genres-label">Genres</span>
			<div class="genres">
				{#each tags as genre (genre)}<GenrePill
						label={genre}
						variant="neutral-rounded"
						disabled={busy}
						onRemove={() => removeGenre(genre)}
					/>{/each}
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
			<span>Explicit content</span>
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
	<footer class="mobile-footer">
		<button class="mobile-save" type="submit" disabled={busy}>Save changes</button>
		<button class="mobile-remove" type="button" disabled={busy} onclick={onDelete}
			>Remove file</button
		>
	</footer>
</form>

<style>
	* {
		box-sizing: border-box;
	}

	form {
		--musify-upload-editor-panel-width: 500px;
		--musify-upload-editor-panel-min-height: 562px;
		--musify-upload-editor-cover-size: 136px;
		--musify-upload-editor-field-group-width: 400px;
		--musify-upload-editor-control-radius: 10px;
		--musify-upload-editor-genre-group-min-height: 42px;
		--musify-upload-editor-select-width: 48px;
		--musify-upload-editor-switch-width: 52px;
		--musify-upload-editor-switch-height: 28px;
		--musify-upload-editor-switch-padding: 3px;
		--musify-upload-editor-switch-radius: 14px;
		--musify-upload-editor-switch-thumb-size: 22px;
		--musify-upload-editor-switch-thumb-radius: 11px;

		display: flex;
		flex-direction: column;
		align-items: center;
		align-self: flex-start;
		gap: var(--musify-spacing-medium);
		width: var(--musify-upload-editor-panel-width);
		flex-shrink: 0;
		min-height: var(--musify-upload-editor-panel-min-height);
		padding: var(--musify-spacing-large);
		border-radius: var(--musify-radius-large);
		background: var(--musify-color-bg-surface);
		box-shadow: -12px 8px 32px #00000059;
	}
	.mobile-heading,
	.mobile-artists,
	.mobile-footer {
		display: none;
	}
	h2,
	p {
		margin: 0;
	}
	h2 {
		font-size: var(--musify-font-size-heading-medium);
		font-weight: var(--musify-font-weight-semi-bold);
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
		font-weight: var(--musify-font-weight-medium);
	}
	.cover-picker {
		display: flex;
		align-items: center;
		justify-content: center;
		width: var(--musify-upload-editor-cover-size);
		height: var(--musify-upload-editor-cover-size);
		overflow: hidden;
		border-radius: var(--musify-upload-editor-control-radius);
		background: var(--musify-color-bg-image-placeholder);
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
	}
	.fields {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-medium);
		width: var(--musify-upload-editor-field-group-width);
	}
	.field {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
	}
	.field > span {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-caption);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-medium);
	}
	input {
		width: 100%;
		padding: var(--musify-spacing-small);
		border: 0;
		border-radius: var(--musify-upload-editor-control-radius);
		background: var(--musify-color-bg-raised);
		color: var(--musify-color-text-primary);
		font: inherit;
		font-size: var(--musify-font-size-small);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-large);
	}
	.genres {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--musify-spacing-extra-small);
		min-height: var(--musify-upload-editor-genre-group-min-height);
		padding: var(--musify-spacing-extra-small);
		border-radius: var(--musify-upload-editor-control-radius);
		background: var(--musify-color-bg-raised);
	}
	.genres {
		--musify-genre-pill-padding-block: var(--musify-spacing-extra-extra-small);
		--musify-genre-pill-padding-inline: var(--musify-spacing-extra-small);
		--musify-genre-pill-neutral-padding-right: var(--musify-spacing-small);
		--musify-genre-pill-neutral-background: var(--musify-color-bg-raised);
		--musify-genre-pill-neutral-text-color: var(--musify-color-text-primary);
	}
	select {
		appearance: none;
		border: 0;
		padding: 0;
		width: var(--musify-upload-editor-select-width);
		color: var(--musify-color-text-secondary);
		background: transparent;
		font: inherit;
		font-size: var(--musify-font-size-small);
		font-weight: var(--musify-font-weight-medium);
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
		width: var(--musify-upload-editor-switch-width);
		height: var(--musify-upload-editor-switch-height);
		padding: var(--musify-upload-editor-switch-padding);
		border-radius: var(--musify-upload-editor-switch-radius);
		background: var(--musify-color-border-subtle);
	}
	.switch span {
		width: var(--musify-upload-editor-switch-thumb-size);
		height: var(--musify-upload-editor-switch-thumb-size);
		border-radius: var(--musify-upload-editor-switch-thumb-radius);
		background: var(--musify-color-text-primary);
	}
	@container application (max-width: 1024px) {
		form {
			--musify-upload-editor-cover-size: 128px;
			--musify-upload-editor-mobile-header-control-size: 56px;
			--musify-upload-editor-mobile-header-height: 80px;
			--musify-upload-editor-mobile-header-bleed: var(--musify-spacing-large);
			--musify-upload-editor-mobile-field-min-height: 48px;
			--musify-upload-editor-mobile-action-height: 48px;

			position: fixed;
			inset: 0;
			z-index: 110;
			align-self: stretch;
			width: auto;
			height: 100%;
			min-height: 0;
			padding: 0 var(--musify-spacing-large) var(--musify-spacing-extra-large);
			overflow-y: auto;
			border-radius: 0;
			background: var(--musify-color-bg-base);
			box-shadow: none;
			gap: 0;
		}
		.heading {
			display: none;
		}
		.mobile-heading {
			box-sizing: border-box;
			display: grid;
			grid-template-columns:
				var(--musify-upload-editor-mobile-header-control-size)
				minmax(0, 1fr) var(--musify-upload-editor-mobile-header-control-size);
			align-items: center;
			flex: 0 0 var(--musify-upload-editor-mobile-header-height);
			width: calc(
				100% + var(--musify-upload-editor-mobile-header-bleed) +
					var(--musify-upload-editor-mobile-header-bleed)
			);
			margin: 0 calc(0px - var(--musify-upload-editor-mobile-header-bleed));
			padding: 0 var(--musify-spacing-large);
		}
		.mobile-heading h2 {
			margin: 0;
			text-align: center;
			font-size: var(--musify-font-size-heading-small);
			line-height: var(--musify-line-height-metric);
		}
		.mobile-heading button {
			color: var(--musify-color-text-secondary);
			font-size: var(--musify-font-size-label);
			text-align: left;
		}
		.cover-picker {
			flex: 0 0 var(--musify-upload-editor-cover-size);
			width: var(--musify-upload-editor-cover-size);
			height: var(--musify-upload-editor-cover-size);
			margin-top: 39px;
			border-radius: var(--musify-radius-large);
			background: var(--musify-color-bg-surface);
		}
		.fields {
			box-sizing: border-box;
			width: 100%;
			margin-top: var(--musify-spacing-extra-large);
			gap: var(--musify-spacing-medium);
			padding: var(--musify-spacing-medium);
			border-radius: var(--musify-radius-large);
			background: var(--musify-color-bg-surface);
		}
		.field > span {
			font-size: var(--musify-font-size-label);
			font-weight: var(--musify-font-weight-regular);
			line-height: var(--musify-line-height-heading-small);
			text-transform: none;
		}
		input,
		.genres,
		.artist-control,
		.explicit-setting {
			box-sizing: border-box;
			min-height: var(--musify-upload-editor-mobile-field-min-height);
			border-radius: var(--musify-upload-editor-control-radius);
			background: var(--musify-color-bg-raised);
		}
		input {
			padding: 0 var(--musify-spacing-medium);
		}
		.mobile-artists {
			display: flex;
		}
		.artist-control {
			display: flex;
			align-items: center;
			gap: var(--musify-spacing-small);
			padding: 0 var(--musify-spacing-small);
			color: var(--musify-color-text-secondary);
			font-size: var(--musify-font-size-extra-small);
		}
		.artist-control > span {
			padding: var(--musify-upload-chip-padding-block, 6px) var(--musify-spacing-small);
			border-radius: var(--musify-radius-small);
			background: var(--musify-color-bg-raised);
		}
		.artist-control button {
			color: var(--musify-color-text-primary);
			font-size: var(--musify-font-size-small);
		}
		.genres {
			padding: 0 var(--musify-spacing-small);
			background: var(--musify-color-bg-surface);
		}
		.explicit-setting {
			padding: 0 var(--musify-spacing-medium);
		}
		.mobile-footer {
			display: flex;
			flex-direction: column;
			gap: var(--musify-spacing-extra-small);
			width: 100%;
			margin-top: auto;
			padding-top: var(--musify-spacing-medium);
		}
		.mobile-save,
		.mobile-remove {
			width: 100%;
			height: var(--musify-upload-editor-mobile-action-height);
			border-radius: var(--musify-radius-fully-rounded);
			font-size: var(--musify-font-size-navigation);
			font-weight: var(--musify-font-weight-medium);
		}
		.mobile-save {
			background: var(--musify-color-accent-primary);
			color: var(--musify-color-text-on-accent);
		}
		.mobile-remove {
			background: var(--musify-color-status-error);
			color: var(--musify-color-text-on-accent);
			font-size: var(--musify-font-size-label);
			line-height: var(--musify-line-height-heading-small);
		}
	}
</style>
