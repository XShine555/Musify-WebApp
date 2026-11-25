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
	import CollectionHeader from '#lib/components/collections/CollectionHeader.svelte';
	import PlaylistDeletionConfirmation from '#lib/components/playlists/PlaylistDeletionConfirmation.svelte';
	import PlaylistEditor from '#lib/components/playlists/PlaylistEditor.svelte';
	import SongTable from '#lib/components/catalog/SongTable.svelte';
	import SearchField from '#lib/components/ui/SearchField.svelte';
	import { validatePlaylistMetadata } from '#lib/data/playlists';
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
	import { resolveHref } from '#lib/utils/resolve-href.ts';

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
			await goto(resolveHref(themeHref('/library', resolveTheme(page.url))));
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

<div data-page-content class="playlist">
	<CollectionHeader
		title={data.details.playlist.name}
		description={data.details.playlist.description}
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
						if (event.key === 'Enter') {
							nameInput?.blur();
						}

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
					onclick={() => selectTrack(0)}><Icon icon={playArrowIcon} /></button
				>
			{/if}
			<button
				class="control-edit"
				type="button"
				aria-label="Edit playlist"
				disabled={!canOpenEditor}
				onclick={openEditor}><Icon icon={editOutlineRoundedIcon} /></button
			>
			<button
				class="control-delete"
				type="button"
				aria-label="Delete playlist"
				disabled={!canOpenDeletion}
				onclick={openDeletion}><Icon icon={deleteOutlineRoundedIcon} /></button
			>
		</div>
		{#if data.details.tracks.length}
			<div class="playlist-search">
				<SearchField
					label="Search songs in this playlist"
					placeholder="Search this playlist…"
					icon={searchIcon}
					variant="table"
					style="--musify-search-field-height: var(--musify-playlist-search-height); --musify-search-field-gap: var(--musify-spacing-small); --musify-search-field-padding-block: var(--musify-spacing-none); --musify-search-field-background: var(--musify-control-background, var(--musify-color-bg-surface));"
					inputStyle="--musify-search-field-font-size: var(--musify-font-size-small); --musify-search-field-line-height: var(--musify-line-height-large);"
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
				if (!busy && !deletionPending) {
					deletionOpen = false;
				}
			}}
		/>
	{/if}
</div>

<style>
	.playlist {
		--musify-playlist-empty-header-height: 136px;
		--musify-playlist-empty-header-cover-size: 112px;
		--musify-playlist-controls-height-default: 64px;
		--musify-playlist-controls-height-desktop: 56px;
		--musify-playlist-controls-height-mobile: 124px;
		--musify-playlist-controls-height-mobile-empty: 64px;
		--musify-playlist-control-height-mobile: 48px;
		--musify-playlist-controls-padding-bottom-desktop: 6px;
		--musify-playlist-search-width-desktop: 420px;
		--musify-playlist-search-height: var(--musify-search-field-height-compact);
		--musify-playlist-search-height-mobile: 48px;
		--musify-playlist-empty-height-desktop: 569px;
		--musify-playlist-empty-min-height-mobile: 400px;
		--musify-playlist-empty-action-height-mobile: 48px;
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
	:global(main.has-player) .playlist {
		padding-bottom: var(--musify-spacing-none);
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
	.songs.empty {
		display: grid;
		height: var(--musify-playlist-empty-height-desktop);
		min-height: var(--musify-playlist-empty-height-desktop);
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
		flex: 0 0 var(--musify-icon-button-size-collection);
		width: var(--musify-icon-button-size-collection);
		height: var(--musify-icon-button-size-collection);
		padding: 0;
		border: 0;
		border-radius: var(--musify-radius-fully-rounded);
		background: var(--musify-control-background, var(--musify-color-bg-surface));
		color: var(--musify-color-icon-secondary);
	}
	.control-play {
		flex-basis: var(--musify-icon-button-size-collection-play);
		width: var(--musify-icon-button-size-collection-play);
		height: var(--musify-icon-button-size-collection-play);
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
		:global([data-app-shell] .content-panel) > .playlist[data-page-content] {
			gap: var(--musify-spacing-small);
			padding-bottom: var(--musify-spacing-large);
		}
		.playlist-controls {
			flex-basis: var(--musify-playlist-controls-height-desktop);
			padding-block: var(--musify-spacing-minimal)
				var(--musify-playlist-controls-padding-bottom-desktop);
		}
	}

	@container application (max-width: 1024px) {
		.playlist {
			--musify-playlist-search-height: var(--musify-playlist-search-height-mobile);
			padding: var(--musify-spacing-medium) var(--musify-spacing-large) var(--musify-spacing-large);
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
