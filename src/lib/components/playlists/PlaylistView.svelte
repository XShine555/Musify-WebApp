<script lang="ts">
	import Icon from '@iconify/svelte';
	import { getContext, onDestroy, tick } from 'svelte';
	import { beforeNavigate, goto } from '$app/navigation';
	import searchIcon from '@iconify-icons/material-symbols/search';
	import playArrowIcon from '@iconify-icons/material-symbols/play-arrow';
	import deleteRoundedIcon from '@iconify-icons/material-symbols/delete-rounded';
	import editRoundedIcon from '@iconify-icons/material-symbols/edit-rounded';

	import { refreshData } from '#lib/utils/streamed.svelte.ts';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import CollectionHeader from '#lib/components/collections/CollectionHeader.svelte';
	import PlaylistDeletionConfirmation from '#lib/components/playlists/PlaylistDeletionConfirmation.svelte';
	import PlaylistEditor from '#lib/components/playlists/PlaylistEditor.svelte';
	import SongTable from '#lib/components/catalog/SongTable.svelte';
	import SearchField from '#lib/components/ui/SearchField.svelte';
	import {
		MAX_DESCRIPTION_LENGTH_CHARACTERS,
		MAX_PLAYLIST_NAME_LENGTH_CHARACTERS
	} from '#lib/data/limits';
	import { validatePlaylistMetadata } from '#lib/data/playlists';
	import type { PlaylistDraft } from '#lib/data/playlists';
	import { filterTracks, sumDurations } from '#lib/data/tracks';
	import { savePlaylistDraft } from '#lib/playlists/save';
	import { MutationError } from '#lib/utils/mutation';
	import { PlaylistDeletionFlow } from '#lib/playlists/deletion-flow.svelte.ts';
	import { PlaylistTrackRemovalFlow } from '#lib/playlists/removal-flow.svelte.ts';
	import {
		PLAYLIST_MUTATION_CONTEXT,
		type PlaylistMutationCoordinator
	} from '#lib/playlists/mutations.svelte.ts';
	import { PLAYBACK_CONTEXT, type PlaybackSession } from '#lib/player/session.svelte.ts';
	import type { PageProps } from '#route-types/(app)/playlists/[id]';
	import { resolveHref } from '#lib/utils/resolve-href';

	type Props = {
		details: Awaited<PageProps['data']['details']>;
		isPending?: boolean;
	};

	let { details, isPending = false }: Props = $props();
	const playback = getContext<PlaybackSession>(PLAYBACK_CONTEXT);
	const playlistMutations = getContext<PlaylistMutationCoordinator>(PLAYLIST_MUTATION_CONTEXT);
	let query = $state('');
	let editingName = $state(false);
	let editingDescription = $state(false);
	let nameDraft = $state('');
	let descriptionDraft = $state('');
	let isSaving = $state(false);
	let isSaveUncertain = $state(false);
	let editorOpen = $state(false);
	let actionMessage = $state('');
	let nameInput = $state<HTMLInputElement>();
	let descriptionInput = $state<HTMLTextAreaElement>();
	const lifetime = new AbortController();
	const trackRemoval = new PlaylistTrackRemovalFlow({
		request: fetch,
		coordinator: playlistMutations,
		signal: lifetime.signal,
		onRemoved: () => refreshData('app:playlists')
	});
	const deletion = new PlaylistDeletionFlow({
		request: fetch,
		coordinator: playlistMutations,
		signal: lifetime.signal,
		onDeleted: async () => {
			await goto(resolveHref('/library'));
			await refreshData('app:playlists');
		}
	});

	const filteredTracks = $derived(filterTracks(details.tracks, query));
	const durationSeconds = $derived(sumDurations(details.tracks));
	const busy = $derived(isSaving || trackRemoval.isBusy || deletion.isRequestPending);
	const isOwner = $derived(details.playlist.role === 'Owner');
	const isEditor = $derived(isOwner || details.playlist.role === 'CoAuthor');
	const canEdit = $derived(!busy && !isSaveUncertain && isEditor);
	const removalPending = $derived(
		busy || playlistMutations.hasOperationLock('remove', details.playlist.id) || !isEditor
	);
	const canOpenEditor = $derived(!busy && isEditor);
	const canOpenDeletion = $derived(!busy && isOwner);
	const canDelete = $derived(
		canOpenDeletion && !playlistMutations.isLocked('delete', details.playlist.id)
	);

	onDestroy(() => {
		lifetime.abort();
	});

	beforeNavigate((navigation) => {
		if (busy) {
			navigation.cancel();
		} else {
			editingName = false;
			editingDescription = false;
			query = '';
			deletion.close();
		}
	});

	function selectTrack(index: number) {
		playback.playFrom(
			{ type: 'Playlist', id: details.playlist.id },
			{ tracks: filteredTracks, index, isFiltered: query.trim() !== '' }
		);
	}

	function currentDraft(overrides: Partial<PlaylistDraft> = {}): PlaylistDraft {
		return {
			name: details.playlist.name,
			description: details.playlist.description ?? '',
			visibility: details.playlist.visibility,
			cover: null,
			...overrides
		};
	}

	async function saveDraft(draft: PlaylistDraft) {
		isSaving = true;
		try {
			await savePlaylistDraft({
				request: fetch,
				draft,
				original: details.playlist,
				signal: lifetime.signal
			});
			await refreshData('app:playlists');
		} finally {
			isSaving = false;
		}
	}

	async function saveEditedPlaylist(draft: PlaylistDraft, signal: AbortSignal) {
		await savePlaylistDraft({
			request: fetch,
			draft,
			original: details.playlist,
			signal
		});
		editorOpen = false;
		await refreshData('app:playlists');
	}

	function openEditor() {
		if (canOpenEditor) {
			editorOpen = true;
		}
	}

	function openDeletion() {
		if (canOpenDeletion) {
			deletion.open({ id: details.playlist.id, name: details.playlist.name });
		}
	}

	function confirmDeletion() {
		if (canDelete) {
			void deletion.confirm();
		}
	}

	async function editText(field: 'name' | 'description') {
		if (!canEdit) {
			return;
		}

		if (field === 'name') {
			nameDraft = details.playlist.name;
			editingName = true;
			await tick();
			nameInput?.focus();
			nameInput?.select();
		} else {
			descriptionDraft = details.playlist.description ?? '';
			editingDescription = true;
			await tick();
			descriptionInput?.focus();
		}
	}

	async function saveText(field: 'name' | 'description') {
		if (busy || !isEditor) {
			return;
		}

		const draft = currentDraft(
			field === 'name' ? { name: nameDraft } : { description: descriptionDraft }
		);
		if (
			draft.name === details.playlist.name &&
			draft.description === (details.playlist.description ?? '')
		) {
			editingName = false;
			editingDescription = false;

			return;
		}

		actionMessage = '';

		try {
			validatePlaylistMetadata(draft.name, draft.description);
			await saveDraft(draft);
			editingName = false;
			editingDescription = false;
		} catch (failure) {
			isSaveUncertain = failure instanceof MutationError && failure.isUncertain;
			actionMessage =
				failure instanceof Error ? failure.message : 'The playlist could not be updated.';
		}
	}

	async function removeTrack(trackId: string) {
		if (removalPending || !details.tracks.some((track) => track.id === trackId)) {
			return;
		}

		actionMessage = '';
		await trackRemoval.remove({ playlistId: details.playlist.id, trackId });
		actionMessage = trackRemoval.errorMessage;
	}
</script>

<svelte:head
	><title>{isPending ? 'Musify' : `${details.playlist.name} - Musify`}</title></svelte:head
>

<div data-page-content class="playlist">
	<CollectionHeader
		title={details.playlist.name}
		description={details.playlist.description}
		coverSrc={details.playlist.coverSrc}
		count={details.tracks.length}
		{durationSeconds}
		visibility={details.playlist.visibility}
		ownerName={isOwner ? undefined : details.playlist.ownerName}
		showDescription={Boolean(details.playlist.description?.trim()) || canEdit}
		{isPending}
	>
		{#snippet titleContent()}
			{#if editingName}
				<input
					bind:this={nameInput}
					class="inline-title"
					bind:value={nameDraft}
					maxlength={MAX_PLAYLIST_NAME_LENGTH_CHARACTERS}
					aria-label="Playlist name"
					disabled={busy}
					onblur={() => void saveText('name')}
					onkeydown={(event) => {
						if (event.key === 'Enter') {
							nameInput?.blur();
						}

						if (event.key === 'Escape') {
							nameDraft = details.playlist.name;
							editingName = false;
						}
					}}
				/>
			{:else}
				<span
					class:editable={canEdit}
					role="button"
					tabindex="0"
					aria-disabled={!canEdit}
					title={canEdit ? 'Double-click to edit' : undefined}
					ondblclick={() => void editText('name')}
					onkeydown={(event) => {
						if (event.key === 'Enter' || event.key === ' ') {
							event.preventDefault();
							void editText('name');
						}
					}}>{details.playlist.name}</span
				>
			{/if}
		{/snippet}
		{#snippet descriptionContent()}
			{#if editingDescription}
				<textarea
					bind:this={descriptionInput}
					class="inline-description"
					bind:value={descriptionDraft}
					maxlength={MAX_DESCRIPTION_LENGTH_CHARACTERS}
					aria-label="Playlist description"
					disabled={busy}
					onblur={() => void saveText('description')}
					onkeydown={(event) => {
						if (event.key === 'Escape') {
							descriptionDraft = details.playlist.description ?? '';
							editingDescription = false;
						}
					}}></textarea>
			{:else}
				<span
					class:editable={canEdit}
					role="button"
					tabindex="0"
					aria-disabled={!canEdit}
					title={canEdit ? 'Double-click to edit' : undefined}
					ondblclick={() => void editText('description')}
					onkeydown={(event) => {
						if (event.key === 'Enter' || event.key === ' ') {
							event.preventDefault();
							void editText('description');
						}
					}}>{details.playlist.description?.trim() || 'Add a description'}</span
				>
			{/if}
		{/snippet}
	</CollectionHeader>
	<div
		class="playlist-controls"
		class:empty-controls={!details.tracks.length}
		class:musify-skeleton={isPending}
		inert={isPending}
	>
		<div class="playlist-actions">
			{#if details.tracks.length}
				<button
					class="control-play"
					data-bone="shape"
					type="button"
					aria-label="Play playlist"
					disabled={!filteredTracks.length}
					onclick={() => selectTrack(0)}><Icon icon={playArrowIcon} /></button
				>
			{/if}
			<button
				class="control-edit"
				data-bone="shape"
				type="button"
				aria-label="Edit playlist"
				disabled={!canOpenEditor}
				onclick={openEditor}><Icon icon={editRoundedIcon} /></button
			>
			<button
				class="control-delete"
				data-bone="shape"
				type="button"
				aria-label="Delete playlist"
				disabled={!canOpenDeletion}
				onclick={openDeletion}><Icon icon={deleteRoundedIcon} /></button
			>
		</div>
		{#if details.tracks.length}
			<div class="playlist-search" data-bone="shape">
				<SearchField
					label="Search songs in this playlist"
					placeholder="Search this playlist"
					icon={searchIcon}
					variant="table"
					style="--musify-search-field-height: var(--musify-playlist-search-height); --musify-search-field-gap: var(--musify-spacing-small); --musify-search-field-padding-block: var(--musify-spacing-none); --musify-search-field-background: var(--musify-control-background, var(--musify-color-bg-surface));"
					textSize="small"
					bind:value={query}
				/>
			</div>
		{/if}
	</div>

	{#if actionMessage}
		<p class="error" role="alert">{actionMessage}</p>
	{/if}

	<section class="songs" class:empty={!details.tracks.length} aria-label="Playlist songs">
		{#if details.tracks.length}
			<div class="song-list">
				<SongTable
					tracks={filteredTracks}
					label="Playlist songs"
					showsAddedDate
					playlist={{ id: details.playlist.id, canRemove: canEdit }}
					isRemovalDisabled={removalPending}
					onSelect={selectTrack}
					onRemove={removeTrack}
				/>
			</div>
		{:else}
			<div class="empty-area">
				<EmptyState
					title="This playlist is empty"
					description="Add songs to this playlist and they’ll appear here."
					icon={searchIcon}
					centered
					contentSized
					badgeTone="raised"
				/>
			</div>
		{/if}
	</section>
	{#if editorOpen}
		<PlaylistEditor
			original={details.playlist}
			onSave={saveEditedPlaylist}
			onClose={() => (editorOpen = false)}
			onBusy={(value) => (isSaving = value)}
		/>
	{/if}
	{#if deletion.target}
		<PlaylistDeletionConfirmation
			playlistName={deletion.target.name}
			isBusy={deletion.isBusy}
			isUncertain={deletion.isUncertain}
			errorMessage={deletion.errorMessage}
			onConfirm={confirmDeletion}
			onClose={() => deletion.close()}
		/>
	{/if}
</div>

<style>
	.playlist {
		--musify-playlist-empty-header-height: 136px;
		--musify-playlist-empty-header-cover-size: 112px;
		--musify-playlist-controls-height-default: 64px;
		--musify-playlist-controls-height-desktop: var(--musify-collection-controls-height);
		--musify-playlist-controls-height-mobile: 124px;
		--musify-playlist-controls-height-mobile-empty: 64px;
		--musify-playlist-control-height-mobile: var(--musify-field-height-compact);
		--musify-playlist-search-width-desktop: 420px;
		--musify-playlist-search-height: var(--musify-collection-controls-height);
		--musify-playlist-search-height-mobile: var(--musify-field-height-compact);
		--musify-playlist-empty-min-height-desktop: 320px;
		--musify-playlist-empty-min-height-mobile: 400px;
		--musify-playlist-empty-action-height-mobile: var(--musify-field-height-compact);
		--musify-playlist-inline-editor-border-width: 1px;
		--musify-playlist-inline-editor-padding-block: var(--musify-spacing-extra-extra-small);
		--musify-playlist-inline-editor-padding-inline: var(--musify-spacing-extra-small);
		--musify-playlist-inline-description-min-height: 48px;
	}
	.inline-title,
	.inline-description {
		box-sizing: border-box;
		width: 100%;
		max-width: 100%;
		border: var(--musify-playlist-inline-editor-border-width) solid
			var(--musify-color-border-subtle);
		border-radius: var(--musify-radius-small);
		padding-block: var(--musify-playlist-inline-editor-padding-block);
		padding-inline: var(--musify-playlist-inline-editor-padding-inline);
		background: var(--musify-color-bg-raised);
		color: inherit;
		font: inherit;
	}
	.inline-title {
		font-size: inherit;
		font-weight: inherit;
		line-height: inherit;
	}
	.inline-description {
		min-height: var(--musify-playlist-inline-description-min-height);
		resize: vertical;
	}
	.editable {
		cursor: text;
	}
	.error {
		margin: 0;
		padding-bottom: var(--musify-spacing-small);
		color: var(--musify-color-status-error);
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
	}
	.playlist {
		--musify-scrollbar-top-inset: 0px;
		margin-top: var(--musify-page-top-inset);
		box-sizing: border-box;
		height: calc(100% - var(--musify-page-top-inset));
		min-height: 0;
		overflow-y: auto;
		padding: 0 var(--musify-page-gutter) 0;
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-none);
	}
	.songs {
		display: flex;
		flex: 1 0 auto;
		min-height: 0;
		min-width: 0;
	}
	.song-list {
		flex: 1;
		min-height: 0;
		min-width: 0;
	}
	/* The empty surface fills the space left under the header instead of a fixed design height. */
	.songs.empty {
		display: grid;
		flex: 1 1 auto;
		min-height: var(--musify-playlist-empty-min-height-desktop);
		background: var(--musify-section-background, var(--musify-color-bg-surface));
		border-radius: var(--musify-radius-large);
	}
	.empty-area {
		display: grid;
		place-items: center;
		padding: var(--musify-spacing-extra-large-plus);
	}
	.playlist-controls {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex: 0 0 var(--musify-playlist-controls-height-default);
		min-width: 0;
		padding-block: var(--musify-spacing-extra-extra-small) var(--musify-spacing-small);
		padding-inline: 0;
		gap: var(--musify-spacing-medium);
	}
	.playlist-actions {
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-extra-small);
	}
	.control-play,
	.control-edit,
	.control-delete {
		box-sizing: border-box;
		display: grid;
		place-items: center;
		flex: 0 0 var(--musify-playlist-search-height);
		width: var(--musify-playlist-search-height);
		height: var(--musify-playlist-search-height);
		padding: 0;
		border: 0;
		border-radius: var(--musify-radius-fully-rounded);
		background: var(--musify-control-background, var(--musify-color-bg-surface));
		color: var(--musify-color-icon-secondary);
	}
	.control-play {
		background: var(--musify-color-accent-primary);
		color: var(--musify-color-text-on-accent);
	}
	.control-delete {
		color: var(--musify-color-status-error);
		background: transparent;
	}
	.control-edit {
		background: transparent;
	}
	.control-edit:not(:disabled),
	.control-delete:not(:disabled) {
		cursor: pointer;
	}
	.control-edit:hover:not(:disabled),
	.control-delete:hover:not(:disabled) {
		background: var(--musify-color-bg-raised);
	}
	.control-play:disabled,
	.control-edit:disabled,
	.control-delete:disabled {
		cursor: not-allowed;
		opacity: 0.5;
	}
	.playlist-search {
		flex: 0 0 var(--musify-playlist-search-width-desktop);
		min-width: 0;
	}
	.control-play :global(svg),
	.control-edit :global(svg),
	.control-delete :global(svg) {
		width: var(--musify-icon-size-default);
		height: var(--musify-icon-size-default);
	}
	@container application (min-width: 1025px) {
		.song-list {
			display: flex;
			flex-direction: column;
		}
		.playlist-controls {
			flex-basis: var(--musify-playlist-controls-height-desktop);
			padding-block: 0;
		}
	}

	@container application (max-width: 1024px) {
		.playlist {
			--musify-playlist-search-height: var(--musify-playlist-search-height-mobile);
			padding: var(--musify-spacing-medium) var(--musify-page-gutter) var(--musify-spacing-large);
		}
		.playlist:has(.songs.empty) {
			--musify-collection-header-min-height: var(--musify-playlist-empty-header-height);
			--musify-collection-header-cover-size: var(--musify-playlist-empty-header-cover-size);
			--musify-collection-header-padding-block: var(--musify-spacing-small);
			--musify-collection-header-padding-inline: var(--musify-spacing-none);
		}
		.playlist-controls {
			flex-basis: var(--musify-playlist-controls-height-mobile);
			flex-direction: column;
			align-items: stretch;
			justify-content: flex-start;
			gap: var(--musify-spacing-small);
		}
		.playlist-controls.empty-controls {
			flex-basis: var(--musify-playlist-controls-height-mobile-empty);
			flex-direction: row;
			justify-content: flex-start;
		}
		.playlist-search {
			flex: 0 0 var(--musify-playlist-search-height);
			height: var(--musify-playlist-search-height);
		}
		.control-play,
		.control-edit,
		.control-delete {
			height: var(--musify-playlist-control-height-mobile);
		}
		.control-delete {
			background: transparent;
		}
		.control-edit {
			flex-basis: var(--musify-playlist-control-height-mobile);
			width: var(--musify-playlist-control-height-mobile);
			height: var(--musify-playlist-control-height-mobile);
		}
		.songs.empty {
			height: auto;
			min-height: var(--musify-playlist-empty-min-height-mobile);
			border-radius: var(--musify-radius-large);
		}
		.songs.empty .empty-area {
			--musify-empty-state-action-min-height: var(--musify-playlist-empty-action-height-mobile);
			--musify-empty-state-action-height: var(--musify-playlist-empty-action-height-mobile);
		}
	}
</style>
