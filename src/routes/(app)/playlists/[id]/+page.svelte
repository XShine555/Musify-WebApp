<script lang="ts">
	import Icon from '@iconify/svelte';
	import { getContext, onDestroy, tick } from 'svelte';
	import { beforeNavigate, goto, invalidate } from '$app/navigation';
	import { page } from '$app/state';
	import searchIcon from '@iconify-icons/ant-design/search-outlined';
	import playArrowIcon from '@iconify-icons/material-symbols/play-arrow';
	import deleteOutlineRoundedIcon from '@iconify-icons/material-symbols/delete-outline-rounded';
	import editOutlineRoundedIcon from '@iconify-icons/material-symbols/edit-outline-rounded';

	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import CollectionHeader from '#lib/components/music/CollectionHeader.svelte';
	import PlaylistDeletionConfirmation from '#lib/components/music/PlaylistDeletionConfirmation.svelte';
	import PlaylistEditor from '#lib/components/music/PlaylistEditor.svelte';
	import SongTable from '#lib/components/music/SongTable.svelte';
	import SearchField from '#lib/components/ui/SearchField.svelte';
	import {
		describePlaylistCover,
		validateDescriptionChange,
		validatePlaylistMetadata
	} from '#lib/data/playlists';
	import type { PlaylistDraft } from '#lib/data/playlists';
	import { PlaylistSaveError, savePlaylistDraft } from '#lib/playlists/save.ts';
	import { PlaylistRemovalError, removePlaylistSong } from '#lib/playlists/membership.ts';
	import { deletePlaylist, PlaylistDeletionError } from '#lib/playlists/delete.ts';
	import {
		PLAYLIST_MUTATION_CONTEXT,
		type PlaylistMutationCoordinator
	} from '#lib/playlists/mutations.svelte.ts';
	import { PLAYBACK_CONTEXT, type PlaybackSession } from '#lib/player/session.svelte.ts';
	import { resolveTheme, themeHref } from '#lib/theme/navigation';
	import type { PageProps } from '#route-types/(app)/playlists/[id]';

	let { data }: PageProps = $props();
	const playback = getContext<PlaybackSession>(PLAYBACK_CONTEXT);
	const playlistMutations = getContext<PlaylistMutationCoordinator>(PLAYLIST_MUTATION_CONTEXT);
	let query = $state('');
	let editingName = $state(false);
	let editingDescription = $state(false);
	let nameDraft = $state('');
	let descriptionDraft = $state('');
	let busy = $state(false);
	let isSaveUncertain = $state(false);
	let editorOpen = $state(false);
	let deletionOpen = $state(false);
	let deletionError = $state('');
	let coverInput: HTMLInputElement;
	let nameInput = $state<HTMLInputElement>();
	let descriptionInput = $state<HTMLTextAreaElement>();
	const removalRequest = new AbortController();
	const deletionRequest = new AbortController();

	const filteredTracks = $derived(
		data.details.tracks.filter((track) =>
			`${track.title} ${track.artist}`.toLowerCase().includes(query.trim().toLowerCase())
		)
	);
	const durationSeconds = $derived(
		data.details.tracks.reduce((total, track) => total + track.durationSeconds, 0)
	);
	const canEdit = $derived(
		!busy && !isSaveUncertain && !data.isIllustrative && data.details.isOwned
	);
	const removalPending = $derived(
		busy ||
			playlistMutations.hasOperationLock('remove', data.details.playlist.id) ||
			data.isIllustrative ||
			!data.details.isOwned
	);
	const canOpenEditor = $derived(!busy && (data.details.isOwned || data.isIllustrative));
	const deletionUncertain = $derived(
		playlistMutations.status('delete', data.details.playlist.id) === 'uncertain'
	);
	const deletionPending = $derived(
		playlistMutations.status('delete', data.details.playlist.id) === 'pending'
	);
	const canOpenDeletion = $derived(!busy && !data.isIllustrative && data.details.isOwned);
	const canDelete = $derived(
		canOpenDeletion && !playlistMutations.isLocked('delete', data.details.playlist.id)
	);

	onDestroy(() => {
		removalRequest.abort();
		deletionRequest.abort();
	});

	beforeNavigate((navigation) => {
		if (busy) {
			navigation.cancel();
		} else {
			editingName = false;
			editingDescription = false;
			query = '';
			deletionOpen = false;
		}
	});

	function selectTrack(index: number) {
		if (data.isIllustrative) {
			return;
		}
		playback.library?.cancelPlaylist();
		void playback.controller?.playQueue(filteredTracks, index);
	}

	function currentDraft(overrides: Partial<PlaylistDraft> = {}): PlaylistDraft {
		return {
			name: data.details.playlist.name,
			description: data.details.playlist.description ?? '',
			visibility: data.details.playlist.visibility,
			cover: null,
			...overrides
		};
	}

	async function saveDraft(draft: PlaylistDraft) {
		const request = new AbortController();
		busy = true;
		try {
			await savePlaylistDraft({
				request: fetch,
				draft,
				original: data.details.playlist,
				signal: request.signal,
				isIllustrative: data.isIllustrative
			});
			await invalidate('app:playlists');
		} finally {
			busy = false;
		}
	}

	async function saveEditedPlaylist(draft: PlaylistDraft, signal: AbortSignal) {
		await savePlaylistDraft({
			request: fetch,
			draft,
			original: data.details.playlist,
			signal,
			isIllustrative: data.isIllustrative
		});
		editorOpen = false;
		await invalidate('app:playlists');
	}

	function openEditor() {
		if (canOpenEditor) {
			editorOpen = true;
		}
	}

	function openDeletion() {
		if (!canOpenDeletion) {
			return;
		}
		const status = playlistMutations.status('delete', data.details.playlist.id);
		deletionError =
			status === 'uncertain'
				? 'The deletion result is uncertain. Refresh the page before trying again.'
				: status === 'pending'
					? 'A deletion is already in progress.'
					: '';
		deletionOpen = true;
	}

	async function confirmDeletion() {
		if (!canDelete) {
			return;
		}
		const playlistId = data.details.playlist.id;
		if (!playlistMutations.begin('delete', playlistId)) {
			return;
		}

		busy = true;
		deletionError = '';
		try {
			await deletePlaylist({
				request: fetch,
				playlistId,
				signal: deletionRequest.signal,
				isIllustrative: data.isIllustrative
			});
			playlistMutations.complete('delete', playlistId);
			deletionOpen = false;
			busy = false;
			await goto(themeHref('/library', resolveTheme(page.url)));
			await invalidate('app:playlists');
		} catch (failure) {
			const isUncertain =
				(failure instanceof PlaylistDeletionError && failure.isUncertain) ||
				deletionRequest.signal.aborted;
			if (isUncertain) {
				playlistMutations.markUncertain('delete', playlistId);
			} else {
				playlistMutations.complete('delete', playlistId);
			}
			if (!deletionRequest.signal.aborted) {
				deletionError =
					failure instanceof Error ? failure.message : 'The playlist could not be deleted.';
			}
		} finally {
			busy = false;
		}
	}

	async function chooseCover(event: Event) {
		const file = (event.currentTarget as HTMLInputElement).files?.[0];
		if (!file || !canEdit) {
			return;
		}

		try {
			describePlaylistCover(file);
			await saveDraft(currentDraft({ cover: file }));
		} catch (failure) {
			isSaveUncertain = failure instanceof PlaylistSaveError && failure.isUncertain;
			window.alert(failure instanceof Error ? failure.message : 'The cover could not be updated.');
		} finally {
			coverInput.value = '';
		}
	}

	async function editText(field: 'name' | 'description') {
		if (!canEdit) {
			return;
		}
		if (field === 'name') {
			nameDraft = data.details.playlist.name;
			editingName = true;
			await tick();
			nameInput?.focus();
			nameInput?.select();
		} else {
			descriptionDraft = data.details.playlist.description ?? '';
			editingDescription = true;
			await tick();
			descriptionInput?.focus();
		}
	}

	async function saveText(field: 'name' | 'description') {
		if (busy || !data.details.isOwned || data.isIllustrative) {
			return;
		}
		const draft = currentDraft(
			field === 'name' ? { name: nameDraft } : { description: descriptionDraft }
		);
		if (
			draft.name === data.details.playlist.name &&
			draft.description === (data.details.playlist.description ?? '')
		) {
			editingName = false;
			editingDescription = false;
			return;
		}

		try {
			validatePlaylistMetadata(draft.name, draft.description);
			validateDescriptionChange(draft.description, data.details.playlist);
			await saveDraft(draft);
			editingName = false;
			editingDescription = false;
		} catch (failure) {
			isSaveUncertain = failure instanceof PlaylistSaveError && failure.isUncertain;
			window.alert(
				failure instanceof Error ? failure.message : 'The playlist could not be updated.'
			);
		}
	}

	async function removeTrack(trackId: string) {
		const playlistId = data.details.playlist.id;
		if (
			removalPending ||
			!data.details.tracks.some((track) => track.id === trackId) ||
			!playlistMutations.begin('remove', playlistId, trackId)
		) {
			return;
		}

		busy = true;
		try {
			await removePlaylistSong({
				request: fetch,
				playlistId: data.details.playlist.id,
				trackId,
				signal: removalRequest.signal,
				isIllustrative: data.isIllustrative
			});
			playlistMutations.complete('remove', playlistId, trackId);
			await invalidate('app:playlists');
		} catch (failure) {
			const isUncertain =
				(failure instanceof PlaylistRemovalError && failure.isUncertain) ||
				removalRequest.signal.aborted;
			if (isUncertain) {
				playlistMutations.markUncertain('remove', playlistId, trackId);
			} else {
				playlistMutations.complete('remove', playlistId, trackId);
			}
			if (!removalRequest.signal.aborted) {
				window.alert(failure instanceof Error ? failure.message : 'The song could not be removed.');
			}
		} finally {
			busy = false;
		}
	}
</script>

<svelte:head><title>{data.details.playlist.name} - Musify</title></svelte:head>

<div class="playlist">
	<input
		bind:this={coverInput}
		class="cover-input"
		type="file"
		accept=".jpg,.jpeg,.png"
		aria-label="Choose playlist cover"
		onchange={chooseCover}
	/>
	<CollectionHeader
		title={data.details.playlist.name}
		description={data.details.playlist.description}
		onEditCover={canEdit ? () => coverInput.click() : undefined}
		coverSrc={data.details.playlist.coverSrc}
		count={data.details.tracks.length}
		{durationSeconds}
		visibility={data.details.playlist.visibility}
		showDescription={Boolean(data.details.playlist.description?.trim()) || canEdit}
	>
		{#snippet titleContent()}
			{#if editingName}
				<input
					bind:this={nameInput}
					class="inline-title"
					bind:value={nameDraft}
					maxlength="50"
					aria-label="Playlist name"
					disabled={busy}
					onblur={() => void saveText('name')}
					onkeydown={(event) => {
						if (event.key === 'Enter') nameInput?.blur();
						if (event.key === 'Escape') {
							nameDraft = data.details.playlist.name;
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
					}}>{data.details.playlist.name}</span
				>
			{/if}
		{/snippet}
		{#snippet descriptionContent()}
			{#if editingDescription}
				<textarea
					bind:this={descriptionInput}
					class="inline-description"
					bind:value={descriptionDraft}
					maxlength="256"
					aria-label="Playlist description"
					disabled={busy}
					onblur={() => void saveText('description')}
					onkeydown={(event) => {
						if (event.key === 'Escape') {
							descriptionDraft = data.details.playlist.description ?? '';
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
					}}>{data.details.playlist.description?.trim() || 'Add a description'}</span
				>
			{/if}
		{/snippet}
	</CollectionHeader>
	<div class="playlist-controls" class:empty-controls={!data.details.tracks.length}>
		<div class="playlist-actions">
			{#if data.details.tracks.length}
				<button
					class="control-play"
					type="button"
					aria-label="Play playlist"
					disabled={data.isIllustrative || !filteredTracks.length}
					onclick={() => selectTrack(0)}
					><Icon icon={playArrowIcon} width="24" height="24" /></button
				>
			{/if}
			<button
				class="control-edit"
				type="button"
				aria-label="Edit playlist"
				disabled={!canOpenEditor}
				onclick={openEditor}><Icon icon={editOutlineRoundedIcon} width="24" height="24" /></button
			>
			<button
				class="control-delete"
				type="button"
				aria-label="Delete playlist"
				disabled={!canOpenDeletion}
				onclick={openDeletion}
				><Icon icon={deleteOutlineRoundedIcon} width="24" height="24" /></button
			>
		</div>
		{#if data.details.tracks.length}
			<div class="playlist-search">
				<SearchField
					label="Search songs in this playlist"
					placeholder="Search this playlist…"
					icon={searchIcon}
					variant="table"
					bind:value={query}
				/>
			</div>
		{/if}
	</div>

	<section class="songs" class:empty={!data.details.tracks.length} aria-label="Playlist songs">
		{#if data.details.tracks.length}
			<div class="song-list">
				<SongTable
					tracks={filteredTracks}
					collectionKind="playlist"
					showToolbar={false}
					playlistId={data.details.playlist.id}
					canRemoveFromPlaylist={canEdit}
					{removalPending}
					playbackUnavailable={data.isIllustrative}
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
					actionLabel="Browse songs"
					actionHref={themeHref('/explore', resolveTheme(page.url))}
					actionSize="small"
					centered
					contentSized
					badgeTone="raised"
				/>
			</div>
		{/if}
	</section>
	{#if editorOpen}
		<PlaylistEditor
			original={data.details.playlist}
			isIllustrative={data.isIllustrative}
			onSave={saveEditedPlaylist}
			onClose={() => (editorOpen = false)}
			onBusy={(value) => (busy = value)}
		/>
	{/if}
	{#if deletionOpen}
		<PlaylistDeletionConfirmation
			playlistName={data.details.playlist.name}
			isBusy={busy || deletionPending}
			isUncertain={deletionUncertain}
			errorMessage={deletionError}
			onConfirm={confirmDeletion}
			onClose={() => {
				if (!busy && !deletionPending) deletionOpen = false;
			}}
		/>
	{/if}
</div>

<style>
	.cover-input {
		display: none;
	}
	.inline-title,
	.inline-description {
		box-sizing: border-box;
		width: 100%;
		max-width: 100%;
		border: 1px solid var(--musify-color-border-subtle);
		border-radius: var(--musify-radius-small);
		padding: 4px 8px;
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
		min-height: 48px;
		resize: vertical;
	}
	.editable {
		cursor: text;
	}
	.playlist {
		box-sizing: border-box;
		height: 100%;
		min-height: 0;
		overflow-y: auto;
		padding: 17px 38px 0;
		display: flex;
		flex-direction: column;
		gap: 0;
	}
	.songs {
		display: flex;
		flex: 1 1 auto;
		min-height: 0;
		min-width: 0;
	}
	.song-list {
		flex: 1;
		min-height: 0;
		min-width: 0;
	}
	.songs.empty {
		display: grid;
		height: 569px;
		min-height: 569px;
		background: var(--musify-color-bg-surface);
		border-radius: var(--musify-radius-large);
	}
	.empty-area {
		display: grid;
		place-items: center;
		padding: 40px;
	}
	.playlist-controls {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex: 0 0 64px;
		min-width: 0;
		padding: 4px 0 12px;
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
		flex: 0 0 40px;
		width: 40px;
		height: 40px;
		padding: 0;
		border: 0;
		border-radius: var(--musify-radius-fully-rounded);
		background: var(--musify-color-bg-surface);
		color: var(--musify-color-icon-secondary);
	}
	.control-play {
		flex-basis: 48px;
		width: 48px;
		height: 48px;
		background: var(--musify-color-accent-primary);
		color: var(--musify-color-text-on-accent);
	}
	.control-delete {
		color: var(--musify-color-status-error);
	}
	.control-play:disabled,
	.control-edit:disabled,
	.control-delete:disabled {
		cursor: not-allowed;
		opacity: 0.5;
	}
	.playlist-search {
		flex: 0 0 420px;
		min-width: 0;
	}
	.playlist-search :global(label[data-variant='table']) {
		height: 44px;
		gap: 12px;
		padding: 0 16px;
		background: var(--musify-color-bg-surface);
	}
	.playlist-search :global(label[data-variant='table'] input) {
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
	}
	@container application (max-width: 1024px) {
		.playlist {
			padding: var(--musify-spacing-medium) var(--musify-spacing-large) var(--musify-spacing-large);
		}
		.playlist > :global(header) {
			box-sizing: border-box;
			padding: var(--musify-spacing-extra-small);
		}
		.playlist:has(.songs.empty) > :global(header) {
			min-height: 136px;
			padding: 12px 0;
		}
		.playlist:has(.songs.empty) > :global(header) :global(.cover) {
			flex-basis: 112px;
			width: 112px;
			height: 112px;
		}
		.playlist-controls {
			flex-basis: 124px;
			flex-direction: column;
			align-items: stretch;
			justify-content: flex-start;
			gap: 12px;
		}
		.playlist-controls.empty-controls {
			flex-basis: 64px;
			flex-direction: row;
			justify-content: flex-start;
		}
		.playlist-search {
			flex: 0 0 48px;
			height: 48px;
		}
		.playlist-search :global(label[data-variant='table']) {
			height: 48px;
			background: var(--musify-color-bg-surface);
		}
		.control-play,
		.control-edit,
		.control-delete {
			height: 48px;
		}
		.control-edit,
		.control-delete {
			position: relative;
			background: transparent;
		}
		.control-edit::before,
		.control-delete::before {
			position: absolute;
			inset: 4px 0;
			border-radius: 50%;
			background: var(--musify-color-bg-raised);
			content: '';
		}
		.control-edit :global(svg),
		.control-delete :global(svg) {
			position: relative;
			z-index: 1;
		}
		.songs.empty {
			height: auto;
			min-height: 400px;
			border-radius: var(--musify-radius-large);
		}
		.songs.empty .empty-area :global(button) {
			min-height: 48px;
			height: 48px;
		}
		.songs :global(.mobile-list) {
			gap: 0;
		}

		.songs :global(.mobile-items) {
			flex: 1;
			min-height: 0;
			overflow-y: auto;
			padding-bottom: var(--musify-spacing-medium);
		}
		.songs :global(.mobile-list) {
			flex: 1;
			min-height: 0;
		}
		.songs :global(.mobile-items button) {
			height: 72px;
		}
	}
</style>
