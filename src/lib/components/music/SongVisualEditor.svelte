<script lang="ts">
	import { untrack } from 'svelte';
	import { invalidate } from '$app/navigation';

	import { saveTrackDraft } from '#lib/music/save';
	import { isGenre, type GenreOption } from '#lib/data/upload';
	import GenrePill from '#lib/components/music/GenrePill.svelte';
	import type { ManagedTrack } from '#lib/types/music';

	let {
		track,
		onClose,
		availableGenres,
		isIllustrative
	}: {
		track: ManagedTrack;
		onClose: () => void;
		availableGenres: readonly GenreOption[];
		isIllustrative: boolean;
	} = $props();

	let title = $state(untrack(() => track.title));
	let genres = $state(untrack(() => [...track.genres]));
	let cover = $state<File | null>(null);
	let isSaving = $state(false);
	let failure = $state('');
	const hasRequiredMetadata = $derived(title.trim().length > 0 && genres.length > 0);
	let coverPreview = $state<string | null>(null);
	let coverInput: HTMLInputElement;

	function close() {
		if (!isSaving) {
			onClose();
		}
	}

	async function save() {
		if (isSaving || isIllustrative || !hasRequiredMetadata) {
			return;
		}
		isSaving = true;
		failure = '';
		try {
			if (!genres.every(isGenre)) {
				throw new Error('Select valid genres.');
			}
			await saveTrackDraft({
				request: fetch,
				track,
				title,
				genres,
				availableGenres,
				cover,
				signal: new AbortController().signal,
				isIllustrative
			});
			await invalidate('app:music');
			onClose();
		} catch (error) {
			failure = error instanceof Error ? error.message : 'The song could not be saved.';
		} finally {
			isSaving = false;
		}
	}

	function removeGenre(genre: string) {
		genres = genres.filter((item) => item !== genre);
	}

	function chooseCover(event: Event) {
		const file = (event.currentTarget as HTMLInputElement).files?.[0];
		if (!file) {
			return;
		}

		cover = file;
		const reader = new FileReader();
		reader.onload = () => {
			if (typeof reader.result === 'string') {
				coverPreview = reader.result;
			}
		};

		reader.readAsDataURL(file);
	}
</script>

<svelte:window
	onkeydown={(event) => {
		if (event.key === 'Escape') {
			close();
		}
	}}
/>

<div class="editor" role="dialog" aria-modal="true" aria-labelledby="editor-title">
	<header>
		<button type="button" class="cancel" disabled={isSaving} onclick={close}>Cancel</button>
		<h1 id="editor-title">Edit song</h1>
		<span aria-hidden="true"></span>
	</header>
	<div class="content">
		<div class="artwork">
			<input
				bind:this={coverInput}
				type="file"
				accept="image/jpeg,image/png"
				onchange={chooseCover}
				aria-label="Choose cover artwork"
				hidden
			/>
			<button
				type="button"
				class="cover"
				onclick={() => coverInput.click()}
				aria-label="Choose cover artwork"
			>
				{#if coverPreview}<img src={coverPreview} alt="" />{:else if track.coverSrc}<img
						src={track.coverSrc}
						alt=""
					/>{:else}<span>Add cover</span>{/if}
			</button>
		</div>
		<div class="fields">
			<label>Song title<input bind:value={title} maxlength="200" /></label>
			<div class="field">
				<span>Genres</span>
				<div class="genre-input">
					{#each genres as genre (genre)}<GenrePill
							label={genre}
							variant="neutral-rounded"
							onRemove={() => removeGenre(genre)}
						/>{/each}
					<select
						aria-label="Add genre"
						value=""
						onchange={(event) => {
							const genre = event.currentTarget.value;
							if (genre && !genres.includes(genre)) {
								genres = [...genres, genre];
							}
							event.currentTarget.value = '';
						}}
						><option value="">+ Add</option
						>{#each availableGenres.filter((option) => !genres.includes(option.genre)) as option}<option
								value={option.genre}>{option.genre}</option
							>{/each}</select
					>
				</div>
			</div>
		</div>
	</div>
	<footer>
		{#if failure}<p role="alert">{failure}</p>{/if}
		<button
			type="button"
			class="save"
			disabled={isSaving || isIllustrative || !hasRequiredMetadata}
			onclick={save}
			title={isIllustrative ? 'Illustrative songs cannot be saved.' : 'Save song metadata'}
			>{isSaving ? 'Saving...' : 'Save changes'}</button
		>
	</footer>
</div>

<style>
	.editor {
		position: fixed;
		inset: 0;
		z-index: 100;
		display: flex;
		flex-direction: column;
		background: var(--musify-color-bg-base);
		color: var(--musify-color-text-primary);
		font-family: var(--musify-font-family-dm-sans), sans-serif;
	}
	header {
		display: grid;
		grid-template-columns: 56px 1fr 56px;
		align-items: center;
		gap: var(--musify-spacing-small);
		flex: 0 0 80px;
		padding: 0 var(--musify-spacing-large);
	}
	header h1 {
		margin: 0;
		text-align: center;
		font-size: var(--musify-font-size-heading-small);
		line-height: var(--musify-line-height-metric);
		font-weight: 600;
	}
	button {
		font: inherit;
		cursor: pointer;
	}
	.cancel {
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-label);
	}
	.content {
		display: flex;
		flex: 1;
		flex-direction: column;
		align-items: stretch;
		justify-content: flex-start;
		min-height: 0;
		overflow-y: auto;
		padding: 0 var(--musify-spacing-large);
	}
	.artwork {
		display: flex;
		flex: 0 0 auto;
		flex-direction: column;
		align-items: center;
		gap: 0;
		container-type: inline-size;
	}
	.cover {
		box-sizing: border-box;
		display: flex;
		flex: 0 0 auto;
		align-items: center;
		justify-content: center;
		width: min(100cqi, clamp(160px, 60cqi, 200px));
		min-width: min(160px, 100cqi);
		max-width: 100%;
		min-height: min(160px, 100cqi);
		max-height: 200px;
		aspect-ratio: 1;
		margin-top: 39px;
		padding: 0;
		overflow: hidden;
		border: 0;
		border-radius: var(--musify-radius-large);
		background: var(--musify-color-bg-surface);
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
		container-type: inline-size;
	}
	.cover > span {
		max-width: calc(100% - 24px);
		font-size: clamp(12px, 5.44cqi, var(--musify-font-size-medium));
		line-height: clamp(18px, 8.16cqi, var(--musify-line-height-metric));
		text-align: center;
		overflow-wrap: anywhere;
	}
	.cover img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.fields {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-medium);
		width: 100%;
		margin-top: var(--musify-spacing-medium);
		padding: var(--musify-spacing-medium);
		border-radius: var(--musify-radius-large);
		background: var(--musify-color-bg-surface);
	}
	.fields > label,
	.field {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
		font-size: var(--musify-font-size-label);
		font-weight: 400;
		line-height: var(--musify-line-height-heading-small);
	}
	.fields > label > input {
		box-sizing: border-box;
		min-height: 48px;
		padding: 0 var(--musify-spacing-medium);
		border: 0;
		border-radius: 10px;
		background: var(--musify-color-bg-raised);
		color: var(--musify-color-text-primary);
		font: inherit;
	}
	.genre-input {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--musify-spacing-extra-small);
		padding: 0 var(--musify-spacing-small);
		background: var(--musify-color-bg-surface);
	}
	.genre-input :global(.genre-pill[data-variant='neutral-rounded']) {
		background: var(--musify-color-bg-raised);
		color: var(--musify-color-text-primary);
		padding-right: var(--musify-spacing-small);
	}
	.genre-input select {
		min-width: 80px;
		min-width: 48px;
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--musify-color-text-secondary);
		font: inherit;
		font-size: var(--musify-font-size-small);
		font-weight: 500;
		line-height: var(--musify-line-height-large);
	}
	footer {
		flex: 0 0 96px;
		box-sizing: border-box;
		padding: var(--musify-spacing-medium) var(--musify-spacing-large)
			var(--musify-spacing-extra-large);
	}
	.save {
		width: 100%;
		height: 48px;
		border: 0;
		border-radius: var(--musify-radius-fully-rounded);
		background: var(--musify-color-accent-primary);
		color: var(--musify-color-text-on-accent);
		font-size: var(--musify-font-size-navigation);
		font-weight: 500;
	}
	.save:disabled {
		background: var(--musify-color-bg-raised);
		color: var(--musify-color-text-secondary);
		opacity: 0.5;
		cursor: not-allowed;
	}
</style>
