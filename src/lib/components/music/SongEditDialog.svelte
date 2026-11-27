<script lang="ts">
	import { onDestroy, onMount, untrack } from 'svelte';
	import { invalidate } from '$app/navigation';

	import Button from '#lib/components/ui/Button.svelte';
	import CoauthorField from '#lib/components/music/CoauthorField.svelte';
	import CoverField from '#lib/components/ui/CoverField.svelte';
	import EditDialog from '#lib/components/ui/EditDialog.svelte';
	import GenreField from '#lib/components/catalog/GenreField.svelte';
	import SwitchField from '#lib/components/ui/SwitchField.svelte';
	import TextField from '#lib/components/ui/TextField.svelte';
	import { coverSrcAtSize } from '#lib/data/artwork';
	import { isGenre, type Genre, type GenreOption } from '#lib/data/upload';
	import { diffCoauthors, syncTrackCoauthors } from '#lib/tracks/coauthors';
	import { saveTrackDraft } from '#lib/tracks/save';
	import type { ManagedTrack, TrackCoauthor } from '#lib/types/music';

	type Props = {
		track: ManagedTrack;
		availableGenres: readonly GenreOption[];
		ownerUserId: string | null;
		canManageCoauthors: boolean;
		isIllustrative: boolean;
		onClose: () => void;
	};

	const TITLE_MAX_LENGTH = 200;

	let { track, availableGenres, ownerUserId, canManageCoauthors, isIllustrative, onClose }: Props =
		$props();

	let title = $state(untrack(() => track.title));
	let genres = $state<Genre[]>(untrack(() => track.genres.filter(isGenre)));
	// Song lists carry only accepted coauthors; pending invitations are loaded when the dialog opens.
	let savedCoauthors = $state<TrackCoauthor[]>(untrack(() => [...track.coauthors]));
	let coauthors = $state<TrackCoauthor[]>(untrack(() => [...track.coauthors]));
	let isLoadingCoauthors = $state(untrack(() => !isIllustrative));
	let cover = $state<File | null>(null);
	let coverPreviewUrl = $state<string | null>(null);
	let isSaving = $state(false);
	let failure = $state('');

	const hasRequiredMetadata = $derived(title.trim().length > 0 && genres.length > 0);
	const coverSrc = $derived(coverPreviewUrl ?? coverSrcAtSize(track.coverSrc, 'medium'));
	const saveUnavailableReason = $derived(
		isIllustrative ? 'Illustrative songs cannot be saved.' : 'Add a title and at least one genre.'
	);

	function describeCoauthorSearchUnavailable() {
		if (isIllustrative) {
			return 'Illustrative songs cannot invite coauthors.';
		}

		return canManageCoauthors ? '' : 'Only the song owner can change its coauthors.';
	}

	function chooseCover(file: File) {
		if (coverPreviewUrl) {
			URL.revokeObjectURL(coverPreviewUrl);
		}

		cover = file;
		coverPreviewUrl = URL.createObjectURL(file);
	}

	async function save() {
		if (isSaving || isLoadingCoauthors || isIllustrative || !hasRequiredMetadata) {
			return;
		}

		isSaving = true;
		failure = '';
		const signal = new AbortController().signal;
		try {
			await saveTrackDraft({
				request: fetch,
				track,
				title,
				genres,
				availableGenres,
				cover,
				signal,
				isIllustrative
			});
			if (canManageCoauthors) {
				await syncTrackCoauthors({
					request: fetch,
					trackId: track.id,
					changes: diffCoauthors(savedCoauthors, coauthors),
					signal
				});
			}

			await invalidate('app:music');
			onClose();
		} catch (error) {
			failure = error instanceof Error ? error.message : 'The song could not be saved.';
		} finally {
			isSaving = false;
		}
	}

	const coauthorRequest = new AbortController();

	onMount(async () => {
		if (isIllustrative) {
			return;
		}

		try {
			const response = await fetch(`/api/tracks/${encodeURIComponent(track.id)}/coauthors`, {
				cache: 'no-store',
				signal: coauthorRequest.signal
			});
			if (!response.ok) {
				throw new Error(`The coauthors could not be loaded (${response.status}).`);
			}

			const members = (await response.json()) as TrackCoauthor[];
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

	onDestroy(() => {
		coauthorRequest.abort();
		if (coverPreviewUrl) {
			URL.revokeObjectURL(coverPreviewUrl);
		}
	});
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
		maxLength={TITLE_MAX_LENGTH}
		isRequired
		isDisabled={isSaving}
		bind:value={title}
	/>
	<CoauthorField
		label="Coauthors"
		{coauthors}
		{ownerUserId}
		isDisabled={isSaving || isLoadingCoauthors || !canManageCoauthors}
		searchUnavailableReason={describeCoauthorSearchUnavailable()}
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
		<Button
			label={isSaving ? 'Saving…' : 'Save changes'}
			size="medium"
			type="submit"
			disabled={isSaving || isIllustrative || !hasRequiredMetadata}
			title={isIllustrative || !hasRequiredMetadata ? saveUnavailableReason : undefined}
		/>
	{/snippet}
</EditDialog>

<style>
	.failure {
		margin: 0;
		color: var(--musify-color-status-error);
		font-size: var(--musify-font-size-label);
		line-height: var(--musify-line-height-heading-small);
	}
</style>
