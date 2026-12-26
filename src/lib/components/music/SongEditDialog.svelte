<script lang="ts">
	import { onDestroy, onMount, untrack } from 'svelte';

	import { refreshData } from '#lib/utils/streamed.svelte.ts';
	import Button from '#lib/components/ui/Button.svelte';
	import CoauthorField from '#lib/components/music/CoauthorField.svelte';
	import CoverField from '#lib/components/ui/CoverField.svelte';
	import EditDialog from '#lib/components/ui/EditDialog.svelte';
	import GenreField from '#lib/components/catalog/GenreField.svelte';
	import SwitchField from '#lib/components/ui/SwitchField.svelte';
	import TextField from '#lib/components/ui/TextField.svelte';
	import { coverSrcAtSize } from '#lib/data/artwork';
	import { MAX_TITLE_LENGTH_CHARACTERS } from '#lib/data/limits';
	import { describeUploadFile, isGenreName, type Genre, type GenreOption } from '#lib/data/upload';
	import {
		diffCoauthors,
		loadTrackCoauthors,
		searchCoauthorCandidates,
		syncTrackCoauthors
	} from '#lib/tracks/coauthors';
	import { saveTrackDraft } from '#lib/tracks/save';
	import type { ManagedTrack, TrackCoauthor } from '#lib/types/music';
	import { ObjectUrlPreview } from '#lib/utils/object-url-preview.svelte.ts';

	type Props = {
		track: ManagedTrack;
		availableGenres: readonly GenreOption[];
		ownerUserId: string | null;
		canManageCoauthors: boolean;
		onClose: () => void;
		/** Offered only where the list has no delete button of its own, which is on compact screens. */
		onDelete?: () => void;
	};

	let { track, availableGenres, ownerUserId, canManageCoauthors, onClose, onDelete }: Props =
		$props();

	let title = $state(untrack(() => track.title));
	let genres = $state<Genre[]>(untrack(() => track.genres.filter(isGenreName)));
	// Song lists carry only accepted coauthors; pending invitations are loaded when the dialog opens.
	let savedCoauthors = $state<TrackCoauthor[]>(untrack(() => [...track.coauthors]));
	let coauthors = $state<TrackCoauthor[]>(untrack(() => [...track.coauthors]));
	let isLoadingCoauthors = $state(true);
	let cover = $state<File | null>(null);
	const coverPreview = new ObjectUrlPreview();
	let isSaving = $state(false);
	let failure = $state('');

	const hasRequiredMetadata = $derived(title.trim().length > 0 && genres.length > 0);
	const coverSrc = $derived(coverPreview.url ?? coverSrcAtSize(track.coverSrc, 'medium'));
	const coauthorSearchUnavailableReason = $derived(
		canManageCoauthors ? '' : 'Only the song owner can change its coauthors.'
	);

	function chooseCover(file: File) {
		try {
			describeUploadFile(file, 'picture');
		} catch (error) {
			failure = error instanceof Error ? error.message : 'Choose a valid cover image.';

			return;
		}

		failure = '';
		cover = file;
		coverPreview.show(file);
	}

	async function save() {
		if (isSaving || isLoadingCoauthors || !hasRequiredMetadata) {
			return;
		}

		isSaving = true;
		failure = '';
		const signal = coauthorRequest.signal;
		try {
			await saveTrackDraft({
				request: fetch,
				track,
				title,
				genres,
				availableGenres,
				cover,
				signal
			});
			if (canManageCoauthors) {
				await syncTrackCoauthors({
					request: fetch,
					trackId: track.id,
					changes: diffCoauthors(savedCoauthors, coauthors),
					signal
				});
			}

			await refreshData('app:music');
			onClose();
		} catch (error) {
			failure = error instanceof Error ? error.message : 'The song could not be saved.';
		} finally {
			isSaving = false;
		}
	}

	const coauthorRequest = new AbortController();

	onMount(async () => {
		try {
			const members = await loadTrackCoauthors(track.id, coauthorRequest.signal);
			savedCoauthors = members;
			coauthors = members;
		} catch (error) {
			if (!coauthorRequest.signal.aborted) {
				failure = error instanceof Error ? error.message : 'The coauthors could not be loaded.';
			}
		} finally {
			isLoadingCoauthors = false;
		}
	});

	onDestroy(() => coauthorRequest.abort());
</script>

<EditDialog title="Edit song" isBusy={isSaving} {onClose} onSubmit={save}>
	<CoverField
		label="Cover"
		src={coverSrc}
		accept="image/jpeg,image/png"
		isDisabled={isSaving}
		onSelect={chooseCover}
	/>
	<TextField
		label="Title"
		maxLength={MAX_TITLE_LENGTH_CHARACTERS}
		isRequired
		isDisabled={isSaving}
		bind:value={title}
	/>
	<CoauthorField
		label="Coauthors"
		{coauthors}
		{ownerUserId}
		isDisabled={isSaving || isLoadingCoauthors || !canManageCoauthors}
		searchUnavailableReason={coauthorSearchUnavailableReason}
		searchUsers={searchCoauthorCandidates}
		onChange={(next) => (coauthors = next)}
	/>
	<GenreField
		label="Genres"
		selected={genres}
		options={availableGenres}
		isDisabled={isSaving}
		onChange={(next) => (genres = next)}
	/>
	<SwitchField
		label="Explicit content"
		description="Chosen when the song is uploaded. It cannot be changed afterwards."
		checked={track.isExplicit}
		isDisabled
	/>
	{#if failure}<p class="failure" role="alert">{failure}</p>{/if}

	{#snippet actions()}
		{#if onDelete}
			<span class="delete-action">
				<Button
					label="Delete song"
					size="medium"
					variant="secondary"
					tone="danger"
					disabled={isSaving}
					onclick={onDelete}
				/>
			</span>
		{/if}
		<Button
			label={isSaving ? 'Saving…' : 'Save changes'}
			size="medium"
			type="submit"
			disabled={isSaving || !hasRequiredMetadata}
			title={hasRequiredMetadata ? undefined : 'Add a title and at least one genre.'}
		/>
	{/snippet}
</EditDialog>

<style>
	.delete-action {
		display: none;
	}
	@container application (max-width: 1024px) {
		.delete-action {
			display: contents;
		}
	}
	.failure {
		margin: 0;
		color: var(--musify-color-status-error);
		font-size: var(--musify-font-size-label);
		line-height: var(--musify-line-height-heading-small);
	}
</style>
