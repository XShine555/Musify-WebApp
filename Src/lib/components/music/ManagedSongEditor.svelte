<script lang="ts">
	import { onDestroy } from 'svelte';

	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import GenrePill from '#lib/components/catalog/GenrePill.svelte';
	import { GENRES } from '#lib/data/upload';
	import { genreDisplayName } from '#lib/data/genre-display';
	import type { ManagedTrack } from '#lib/types/music';

	type Props = {
		track: ManagedTrack;
		index: number;
		count: number;
		onClose: () => void;
	};

	let { track, index, count, onClose }: Props = $props();
	let title = $state('');
	let genres = $state<string[]>([]);
	let isExplicit = $state(false);
	let coverPreviewUrl = $state<string | undefined>();
	let coverInput: HTMLInputElement;
	let previousTrackId: string | null = null;

	const genreOptions = $derived(GENRES.filter((genre) => !genres.includes(genre)));
	const coverSrc = $derived(coverPreviewUrl ?? track.coverSrc);

	$effect(() => {
		if (previousTrackId === track.id) {
			return;
		}

		previousTrackId = track.id;
		title = track.title;
		genres = [...track.genres];
		isExplicit = false;
		clearCoverPreview();
	});

	onDestroy(clearCoverPreview);

	function clearCoverPreview() {
		if (!coverPreviewUrl) {
			return;
		}

		URL.revokeObjectURL(coverPreviewUrl);
		coverPreviewUrl = undefined;
	}

	function chooseCover(event: Event) {
		const file = (event.currentTarget as HTMLInputElement).files?.[0];
		if (!file) {
			return;
		}

		clearCoverPreview();
		coverPreviewUrl = URL.createObjectURL(file);
		coverInput.value = '';
	}

	function addGenre(event: Event) {
		const select = event.currentTarget as HTMLSelectElement;
		const genre = select.value;
		if (genre && genreOptions.includes(genre as (typeof GENRES)[number])) {
			genres = [...genres, genre];
		}

		select.value = '';
	}

	function removeGenre(genre: string) {
		genres = genres.filter((selectedGenre) => selectedGenre !== genre);
	}

	function preventSubmit(event: SubmitEvent) {
		event.preventDefault();
	}
</script>

<form onsubmit={preventSubmit} aria-labelledby="song-editor-heading">
	<div class="heading">
		<div class="heading-row">
			<h2 id="song-editor-heading">Edit song</h2>
			<span>Song {index + 1} of {count}</span>
		</div>
		<div class="heading-row">
			<p>Edit the selected song's details.</p>
			<button class="close" type="button" onclick={onClose}>Close</button>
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
		onclick={() => coverInput.click()}
	>
		{#if coverSrc}
			<CoverImage src={coverSrc} />
		{:else}
			<span>Add cover</span>
		{/if}
	</button>

	<div class="fields">
		<label class="field">
			<span>TITLE *</span>
			<input bind:value={title} aria-label="Song title" maxlength="200" />
		</label>
		<div class="field">
			<span id="genres-label">GENRES *</span>
			<div class="genres">
				{#each genres as genre (genre)}
					<GenrePill label={genre} variant="neutral-rounded" onRemove={() => removeGenre(genre)} />
				{/each}
				<select
					aria-labelledby="genres-label"
					disabled={!genreOptions.length}
					onchange={addGenre}
					value=""
				>
					<option value="">+ Add</option>
					{#each genreOptions as genre (genre)}
						<option value={genre}>{genreDisplayName(genre)}</option>
					{/each}
				</select>
			</div>
		</div>
		<div class="field">
			<span>EXPLICIT CONTENT *</span>
			<div class="explicit-setting">
				<p id="explicit-description">
					Specify whether the song contains explicit language or content.
				</p>
				<button
					class="switch"
					class:enabled={isExplicit}
					type="button"
					role="switch"
					aria-label="Explicit content"
					aria-describedby="explicit-description"
					aria-checked={isExplicit}
					title={isExplicit ? 'Yes' : 'No'}
					onclick={() => (isExplicit = !isExplicit)}><span></span></button
				>
			</div>
		</div>
	</div>

	<div class="actions">
		<button class="save" type="button" disabled title="Changes are preview only and are not saved">
			Save changes
		</button>
	</div>
</form>

<style>
	* {
		box-sizing: border-box;
	}

	form {
		--musify-managed-song-editor-max-width: 500px;
		--musify-managed-song-editor-cover-size: 136px;
		--musify-managed-song-editor-fields-width: 400px;
		--musify-managed-song-editor-control-radius: 10px;
		--musify-managed-song-editor-genres-min-height: 42px;
		--musify-managed-song-editor-genre-select-width: 48px;
		--musify-managed-song-editor-switch-width: 52px;
		--musify-managed-song-editor-switch-height: 28px;
		--musify-managed-song-editor-switch-padding: 3px;
		--musify-managed-song-editor-switch-radius: 14px;
		--musify-managed-song-editor-switch-thumb-size: 22px;
		--musify-managed-song-editor-switch-thumb-radius: 11px;
		--musify-managed-song-editor-switch-thumb-travel: 24px;
		display: flex;
		flex: 0 0 auto;
		flex-direction: column;
		align-items: center;
		align-self: start;
		justify-self: start;
		gap: var(--musify-spacing-medium);
		width: min(var(--musify-managed-song-editor-max-width), 100%);
		max-width: var(--musify-managed-song-editor-max-width);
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
		font-weight: var(--musify-font-weight-semi-bold);
		line-height: var(--musify-line-height-size28);
	}

	button {
		padding: 0;
		border: 0;
		background: transparent;
		color: inherit;
		font: inherit;
	}

	.heading {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
		width: 100%;
	}

	.heading-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--musify-spacing-medium);
	}

	.heading-row p,
	.heading-row span,
	.heading-row button {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-label);
		line-height: var(--musify-line-height-heading-small);
	}

	.close {
		font-weight: var(--musify-font-weight-medium);
	}

	.cover-picker {
		display: flex;
		width: var(--musify-managed-song-editor-cover-size);
		height: var(--musify-managed-song-editor-cover-size);
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: var(--musify-spacing-extra-extra-small);
		overflow: hidden;
		border-radius: var(--musify-managed-song-editor-control-radius);
		background: var(--musify-color-bg-image-placeholder);
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
		cursor: pointer;
	}

	.fields {
		display: flex;
		width: var(--musify-managed-song-editor-fields-width);
		flex-direction: column;
		gap: var(--musify-spacing-medium);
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
		border-radius: var(--musify-managed-song-editor-control-radius);
		background: var(--musify-color-bg-raised);
		color: var(--musify-color-text-primary);
		font: inherit;
		font-size: var(--musify-font-size-small);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-large);
	}

	.genres {
		display: flex;
		min-height: var(--musify-managed-song-editor-genres-min-height);
		flex-wrap: wrap;
		align-items: center;
		gap: var(--musify-spacing-extra-small);
		padding: var(--musify-spacing-extra-small);
		border-radius: var(--musify-managed-song-editor-control-radius);
		background: var(--musify-color-bg-surface);
		--musify-genre-pill-neutral-background: var(--musify-color-bg-raised);
		--musify-genre-pill-neutral-text-color: var(--musify-color-text-primary);
		--musify-genre-pill-neutral-padding-right: var(--musify-spacing-small);
	}

	select {
		appearance: none;
		width: var(--musify-managed-song-editor-genre-select-width);
		padding: 0;
		color: var(--musify-color-text-secondary);
		border: 0;
		background: transparent;
		font: inherit;
		font-size: var(--musify-font-size-small);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-large);
		cursor: pointer;
	}

	select:disabled {
		cursor: default;
	}

	option {
		background: var(--musify-color-bg-raised);
		color: var(--musify-color-text-primary);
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
		width: var(--musify-managed-song-editor-switch-width);
		height: var(--musify-managed-song-editor-switch-height);
		align-items: center;
		padding: var(--musify-managed-song-editor-switch-padding);
		border-radius: var(--musify-managed-song-editor-switch-radius);
		background: var(--musify-color-border-subtle);
		cursor: pointer;
	}

	.switch span {
		width: var(--musify-managed-song-editor-switch-thumb-size);
		height: var(--musify-managed-song-editor-switch-thumb-size);
		border-radius: var(--musify-managed-song-editor-switch-thumb-radius);
		background: var(--musify-color-text-primary);
		transition: transform 120ms ease;
	}

	.switch.enabled {
		background: var(--musify-color-accent-primary);
	}

	.switch.enabled span {
		transform: translateX(var(--musify-managed-song-editor-switch-thumb-travel));
	}

	.actions {
		display: flex;
		justify-content: center;
		width: 100%;
		padding-top: var(--musify-spacing-extra-small);
	}

	.save {
		min-height: var(--musify-button-height-large);
		padding: var(--musify-spacing-small) var(--musify-spacing-large);
		border-radius: var(--musify-radius-fully-rounded);
		background: var(--musify-color-accent-primary);
		color: var(--musify-color-text-on-accent);
		font-size: var(--musify-font-size-navigation);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-large);
		cursor: not-allowed;
		opacity: 0.56;
	}
</style>
