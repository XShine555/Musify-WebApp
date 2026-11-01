<script lang="ts">
	import { getContext, onDestroy, tick } from 'svelte';
	import { beforeNavigate, invalidate } from '$app/navigation';
	import { page } from '$app/state';
	import searchIcon from '@iconify-icons/ant-design/search-outlined';

	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import CollectionHeader from '#lib/components/music/CollectionHeader.svelte';
	import CollectionTabs from '#lib/components/music/CollectionTabs.svelte';
	import SongTable from '#lib/components/music/SongTable.svelte';
	import {
		describePlaylistCover,
		validateDescriptionChange,
		validatePlaylistMetadata
	} from '#lib/data/playlists';
	import type { PlaylistDraft } from '#lib/data/playlists';
	import { PlaylistSaveError, savePlaylistDraft } from '#lib/playlists/save.ts';
	import { PlaylistRemovalError, removePlaylistSong } from '#lib/playlists/membership.ts';
	import { PLAYBACK_CONTEXT, type PlaybackSession } from '#lib/player/session.svelte.ts';
	import type { PageProps } from '#route-types/(app)/playlists/[id]';

	let { data }: PageProps = $props();
	const playback = getContext<PlaybackSession>(PLAYBACK_CONTEXT);
	let query = $state('');
	let editingName = $state(false);
	let editingDescription = $state(false);
	let nameDraft = $state('');
	let descriptionDraft = $state('');
	let busy = $state(false);
	let isSaveUncertain = $state(false);
	let isRemovalUncertain = $state(false);
	let coverInput: HTMLInputElement;
	let nameInput = $state<HTMLInputElement>();
	let descriptionInput = $state<HTMLTextAreaElement>();
	const removalRequest = new AbortController();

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
		busy || isRemovalUncertain || data.isIllustrative || !data.details.isOwned
	);

	onDestroy(() => removalRequest.abort());

	beforeNavigate((navigation) => {
		if (busy) {
			navigation.cancel();
		} else {
			editingName = false;
			editingDescription = false;
			query = '';
			isRemovalUncertain = false;
		}
	});

	function selectTrack(index: number) {
		if (data.isIllustrative) return;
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

	async function chooseCover(event: Event) {
		const file = (event.currentTarget as HTMLInputElement).files?.[0];
		if (!file || !canEdit) return;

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
		if (!canEdit) return;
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
		if (busy || !data.details.isOwned || data.isIllustrative) return;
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
		if (removalPending || !data.details.tracks.some((track) => track.id === trackId)) {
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
			await invalidate('app:playlists');
		} catch (failure) {
			if (!removalRequest.signal.aborted) {
				isRemovalUncertain = failure instanceof PlaylistRemovalError && failure.isUncertain;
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
	<CollectionTabs collaborators />

	<section class="songs" class:empty={!data.details.tracks.length} aria-label="Playlist songs">
		{#if data.details.tracks.length}
			<div class="song-list">
				<SongTable
					tracks={filteredTracks}
					bind:query
					collectionKind="playlist"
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
					actionHref={page.url.searchParams.get('theme') === 'light'
						? '/explore?theme=light'
						: '/explore'}
					actionSize="small"
					centered
					contentSized
					badgeTone="raised"
				/>
			</div>
		{/if}
	</section>
</div>

<style>
	.cover-input {
		display: none;
	}
	.inline-title,
	.inline-description {
		width: 100%;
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
		padding: 17px 38px 24px;
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-medium);
	}
	.songs {
		flex-shrink: 0;
		min-width: 0;
	}
	.songs.empty {
		display: grid;
		min-height: 480px;
		background: var(--musify-color-bg-surface);
		border-radius: var(--musify-radius-large);
	}
	.empty-area {
		display: grid;
		place-items: center;
		padding: 40px;
	}
</style>
