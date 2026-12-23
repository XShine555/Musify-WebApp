<script lang="ts">
	import Icon from '@iconify/svelte';
	import { getContext, onDestroy, tick } from 'svelte';
	import { beforeNavigate, goto } from '$app/navigation';
	import { page } from '$app/state';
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
	import { savePlaylistDraft } from '#lib/playlists/save';
	import { MutationError } from '#lib/utils/mutation';
	import { PlaylistDeletionFlow } from '#lib/playlists/deletion-flow.svelte.ts';
	import { PlaylistTrackRemovalFlow } from '#lib/playlists/removal-flow.svelte.ts';
	import {
		PLAYLIST_MUTATION_CONTEXT,
		type PlaylistMutationCoordinator
	} from '#lib/playlists/mutations.svelte.ts';
	import { PLAYBACK_CONTEXT, type PlaybackSession } from '#lib/player/session.svelte.ts';
	import { resolveTheme, themeHref } from '#lib/theme/navigation';
	import type { PageProps } from '#route-types/(app)/playlists/[id]';
	import { resolveHref } from '#lib/utils/resolve-href';

	type Props = {
		data: {
			details: Awaited<PageProps['data']['details']>;
			isIllustrative: boolean;
		};
		isPending?: boolean;
	};

	let { data, isPending = false }: Props = $props();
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
		isIllustrative: () => data.isIllustrative,
		onRemoved: () => refreshData('app:playlists')
	});
	const deletion = new PlaylistDeletionFlow({
		request: fetch,
		coordinator: playlistMutations,
		signal: lifetime.signal,
		isIllustrative: () => data.isIllustrative,
		onDeleted: async () => {
			await goto(resolveHref(themeHref('/library', resolveTheme(page.url))));
			await refreshData('app:playlists');
		}
	});

	const filteredTracks = $derived(
		data.details.tracks.filter((track) =>
			`${track.title} ${track.artist}`.toLowerCase().includes(query.trim().toLowerCase())
		)
	);
	const durationSeconds = $derived(
		data.details.tracks.reduce((total, track) => total + track.durationSeconds, 0)
	);
	const busy = $derived(isSaving || trackRemoval.isBusy || deletion.isRequestPending);
	const isOwner = $derived(data.details.playlist.role === 'Owner');
	const isEditor = $derived(isOwner || data.details.playlist.role === 'CoAuthor');
	const canEdit = $derived(!busy && !isSaveUncertain && !data.isIllustrative && isEditor);
	const removalPending = $derived(
		busy ||
			playlistMutations.hasOperationLock('remove', data.details.playlist.id) ||
			data.isIllustrative ||
			!isEditor
	);
	const canOpenEditor = $derived(!busy && (isEditor || data.isIllustrative));
	const canOpenDeletion = $derived(!busy && !data.isIllustrative && isOwner);
	const canDelete = $derived(
		canOpenDeletion && !playlistMutations.isLocked('delete', data.details.playlist.id)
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
		if (data.isIllustrative) {
			return;
		}

		playback.library?.cancelPlaylist();
		if (query.trim()) {
			void playback.controller?.playQueue(filteredTracks, index);
		} else {
			void playback.controller?.playContext(
				{ type: 'Playlist', id: data.details.playlist.id },
				filteredTracks[index]
			);
		}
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
		isSaving = true;
		try {
			await savePlaylistDraft({
				request: fetch,
				draft,
				original: data.details.playlist,
				signal: request.signal,
				isIllustrative: data.isIllustrative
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
			original: data.details.playlist,
			signal,
			isIllustrative: data.isIllustrative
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
			deletion.open({ id: data.details.playlist.id, name: data.details.playlist.name });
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
		if (busy || !isEditor || data.isIllustrative) {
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
		if (removalPending || !data.details.tracks.some((track) => track.id === trackId)) {
			return;
		}

		actionMessage = '';
		await trackRemoval.remove({ playlistId: data.details.playlist.id, trackId });
		actionMessage = trackRemoval.errorMessage;
	}
</script>

<svelte:head
	><title>{isPending ? 'Musify' : `${data.details.playlist.name} - Musify`}</title></svelte:head
>

<div data-page-content class="playlist">
	<CollectionHeader
		title={data.details.playlist.name}
		description={data.details.playlist.description}
		coverSrc={data.details.playlist.coverSrc}
		count={data.details.tracks.length}
		{durationSeconds}
		visibility={data.details.playlist.visibility}
		showDescription={Boolean(data.details.playlist.description?.trim()) || canEdit}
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
					maxlength={MAX_DESCRIPTION_LENGTH_CHARACTERS}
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
	<div
		class="playlist-controls"
		class:empty-controls={!data.details.tracks.length}
		class:musify-skeleton={isPending}
		inert={isPending}
	>
		<div class="playlist-actions">
			{#if data.details.tracks.length}
				<button
					class="control-play"
					data-bone="shape"
					type="button"
					aria-label="Play playlist"
					disabled={data.isIllustrative || !filteredTracks.length}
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
		{#if data.details.tracks.length}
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

	<section class="songs" class:empty={!data.details.tracks.length} aria-label="Playlist songs">
		{#if data.details.tracks.length}
			<div class="song-list">
				<SongTable
					tracks={filteredTracks}
					collectionKind="playlist"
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
