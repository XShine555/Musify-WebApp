<script lang="ts">
	import { onDestroy, untrack } from 'svelte';

	import Button from '#lib/components/ui/Button.svelte';
	import CoverField from '#lib/components/ui/CoverField.svelte';
	import EditDialog from '#lib/components/ui/EditDialog.svelte';
	import GenreField from '#lib/components/catalog/GenreField.svelte';
	import SwitchField from '#lib/components/ui/SwitchField.svelte';
	import TextField from '#lib/components/ui/TextField.svelte';
	import { MAX_TITLE_LENGTH_CHARACTERS } from '#lib/data/limits';
	import { describeUploadFile, type Genre, type GenreOption } from '#lib/data/upload';
	import type { UploadDraft } from '#lib/upload/controller';

	type DraftChanges = Pick<UploadDraft, 'title' | 'cover' | 'tags' | 'isExplicit'>;

	type Props = {
		draft: UploadDraft;
		index: number;
		count: number;
		genres: readonly GenreOption[];
		busy: boolean;
		onClose: () => void;
		onRemove: () => void;
		onChange: (changes: DraftChanges) => void;
	};

	const COVER_ACCEPT = '.jpg,.jpeg,.png,.webp';

	let { draft, index, count, genres, busy, onClose, onRemove, onChange }: Props = $props();

	let title = $state(untrack(() => draft.title));
	let cover = $state<File | null>(untrack(() => draft.cover));
	let tags = $state<Genre[]>(untrack(() => [...draft.tags]));
	let isExplicit = $state(untrack(() => draft.isExplicit));
	let coverPreviewUrl = $state<string | null>(null);
	let failure = $state('');

	const coverSrc = $derived(coverPreviewUrl ?? draft.coverSrc);

	function chooseCover(file: File) {
		try {
			describeUploadFile(file, 'picture');
		} catch (error) {
			failure = error instanceof Error ? error.message : 'Choose a valid cover image.';

			return;
		}

		if (coverPreviewUrl) {
			URL.revokeObjectURL(coverPreviewUrl);
		}

		failure = '';
		cover = file;
		coverPreviewUrl = URL.createObjectURL(file);
	}

	// The controller validates the changes and throws when they are not acceptable.
	function save() {
		if (busy) {
			return;
		}

		try {
			onChange({ title, cover, tags, isExplicit });
			onClose();
		} catch (error) {
			failure = error instanceof Error ? error.message : 'Invalid song details.';
		}
	}

	onDestroy(() => {
		if (coverPreviewUrl) {
			URL.revokeObjectURL(coverPreviewUrl);
		}
	});
</script>

<EditDialog title="Edit song" isBusy={busy} {onClose} onSubmit={save}>
	<p class="file">File {index + 1} of {count} · {draft.audio.name}</p>
	<CoverField
		label="Cover"
		src={coverSrc}
		accept={COVER_ACCEPT}
		isDisabled={busy}
		onSelect={chooseCover}
	/>
	<TextField
		label="Song title"
		placeholder="Enter song title…"
		maxLength={MAX_TITLE_LENGTH_CHARACTERS}
		isRequired
		isDisabled={busy}
		bind:value={title}
	/>
	<GenreField
		label="Genres"
		selected={tags}
		options={genres}
		isDisabled={busy}
		onChange={(next) => (tags = next)}
	/>
	<SwitchField
		label="Explicit content"
		description="Specify whether the song contains explicit language or content."
		isDisabled={busy}
		bind:checked={isExplicit}
	/>
	{#if failure}<p class="failure" role="alert">{failure}</p>{/if}

	{#snippet actions()}
		<Button
			label="Remove file"
			size="medium"
			variant="secondary"
			tone="danger"
			disabled={busy}
			onclick={onRemove}
		/>
		<Button label="Save changes" size="medium" type="submit" disabled={busy} />
	{/snippet}
</EditDialog>

<style>
	.file,
	.failure {
		margin: 0;
		font-size: var(--musify-font-size-label);
		line-height: var(--musify-line-height-heading-small);
	}

	.file {
		overflow: hidden;
		color: var(--musify-color-text-secondary);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.failure {
		color: var(--musify-color-status-error);
	}
</style>
