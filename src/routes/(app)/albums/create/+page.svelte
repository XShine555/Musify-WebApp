<script lang="ts">
	import { untrack } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import Icon from '@iconify/svelte';
	import searchIcon from '@iconify-icons/ant-design/search-outlined';
	import Button from '#lib/components/ui/Button.svelte';
	import AlbumSongTable from '#lib/components/music/AlbumSongTable.svelte';
	import { describePlaylistCover } from '#lib/data/playlists';
	import { saveAlbum, AlbumSaveError } from '#lib/albums/save.ts';
	import type { PageProps } from '#route-types/(app)/albums/create';

	let { data }: PageProps = $props();
	let title = $state('');
	let description = $state('');
	let query = $state('');
	let cover = $state<File | null>(null);
	let coverPreview = $state('');
	let addedIds = $state<string[]>(
		untrack(() => (data.isIllustrative ? data.tracks.slice(3).map((track) => track.id) : []))
	);
	let isSaving = $state(false);
	let isLocked = $state(false);
	let message = $state('');
	const albumsHref = $derived(
		'/albums' + (page.url.searchParams.get('theme') === 'light' ? '?theme=light' : '')
	);
	const available = $derived(
		data.tracks.filter(
			(track) =>
				!addedIds.includes(track.id) &&
				(track.title + ' ' + track.artist).toLowerCase().includes(query.toLowerCase())
		)
	);
	const added = $derived(addedIds.flatMap((id) => data.tracks.filter((track) => track.id === id)));

	$effect(() => {
		const preview = cover ? URL.createObjectURL(cover) : '';
		coverPreview = preview;
		return () => {
			if (preview) {
				URL.revokeObjectURL(preview);
			}
		};
	});

	function chooseCover(event: Event) {
		const selected = (event.currentTarget as HTMLInputElement).files?.[0];
		if (!selected) {
			return;
		}
		try {
			describePlaylistCover(selected);
			cover = selected;
			message = '';
		} catch (failure) {
			message = failure instanceof Error ? failure.message : 'Invalid cover.';
		}
	}

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (data.isIllustrative || isSaving || isLocked || !cover) {
			return;
		}
		isSaving = true;
		message = '';
		try {
			const result = await saveAlbum(
				fetch,
				{ title, description, cover, trackIds: addedIds },
				new AbortController().signal
			);
			isLocked = true;
			if (result.failedTrackIds.length) {
				message =
					'Album created (' +
					result.albumId +
					'), but ' +
					result.failedTrackIds.length +
					' song additions were not confirmed. Check Albums; do not recreate it.';
			} else {
				await goto(albumsHref, { invalidateAll: true });
			}
		} catch (failure) {
			isLocked = failure instanceof AlbumSaveError && failure.isUncertain;
			message = failure instanceof Error ? failure.message : 'Album creation failed.';
		} finally {
			isSaving = false;
		}
	}
</script>

<svelte:head><title>Create album - Musify</title></svelte:head>
<div class="create-page">
	<header>
		<h1>Create album</h1>
		<p>Complete the details and choose the songs for the album.</p>
	</header>
	<form class="creation" onsubmit={submit}>
		<section class="metadata">
			<div class="metadata-fields">
				<h3>Album details</h3>
				<p>Add a cover and the main details.</p>
				<label class="cover-picker"
					><input
						type="file"
						accept="image/jpeg,image/png"
						required={!cover}
						disabled={isSaving || isLocked}
						onchange={chooseCover}
					/>{#if coverPreview}<img src={coverPreview} alt="Selected album cover" />{:else}<span
							>Add cover</span
						><small>JPG or PNG - Up to 10 MB</small>{/if}</label
				>
				<label class="field"
					>ALBUM TITLE *<input
						bind:value={title}
						required
						maxlength="200"
						placeholder="Enter the album title"
						disabled={isSaving || isLocked}
					/></label
				>
				<label class="field description"
					>DESCRIPTION<textarea
						bind:value={description}
						maxlength="256"
						placeholder="Tell us about this album..."
						disabled={isSaving || isLocked}></textarea></label
				>
				<p class="edit-note">You can edit these details later.</p>
			</div>
			<div class="actions">
				<Button
					type="submit"
					size="medium"
					label="Create album"
					disabled={data.isIllustrative || isSaving || isLocked}
				/><Button
					variant="secondary"
					size="medium"
					label="Cancel"
					disabled={isSaving}
					onclick={() => goto(albumsHref)}
				/>
			</div>
			{#if message}<p role="status">{message}</p>{/if}
		</section>
		<div class="song-lists">
			<section class="song-panel">
				<div class="song-heading">
					<div>
						<h3>Available songs</h3>
					</div>
					<label class="search"
						><Icon icon={searchIcon} width="16" height="16" /><input
							bind:value={query}
							placeholder="Search by name"
							aria-label="Search available songs"
						/></label
					>
				</div>
				<AlbumSongTable
					tracks={available}
					action="Add"
					disabled={isSaving || isLocked}
					onSelect={(id) => {
						addedIds = [...addedIds, id];
					}}
				/>
			</section>
			<section class="song-panel">
				<h3>Added songs</h3>
				<AlbumSongTable
					tracks={added}
					action="Remove"
					disabled={isSaving || isLocked}
					onSelect={(id) => {
						addedIds = addedIds.filter((trackId) => trackId !== id);
					}}
				/>
			</section>
		</div>
	</form>
</div>

<style>
	.create-page {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		height: 100%;
		flex: 1;
		min-height: 0;
		overflow: hidden;
		padding: 17px 38px 24px;
	}
	header {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
		flex: 0 0 72px;
		height: 72px;
		padding-bottom: var(--musify-spacing-small);
	}
	h1,
	h3,
	p {
		margin: 0;
	}
	h1 {
		font-size: var(--musify-font-size-page-title);
		font-weight: 600;
		line-height: var(--musify-line-height-page-title);
	}
	h3 {
		font-size: var(--musify-font-size-heading-medium);
		font-weight: 600;
		line-height: var(--musify-line-height-size28);
		letter-spacing: var(--musify-letter-spacing-tight02);
	}
	p {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
	}
	.creation {
		display: grid;
		flex: 1;
		grid-template-columns: 430px minmax(0, 1fr);
		gap: var(--musify-spacing-large);
		margin-top: 20px;
		min-height: 0;
		min-width: 0;
	}
	.metadata {
		display: flex;
		flex-direction: column;
		box-sizing: border-box;
		min-height: 0;
		border-radius: var(--musify-radius-large);
		background: var(--musify-color-bg-surface);
		padding: 22px 24px 24px;
		overflow: hidden;
	}
	.metadata-fields {
		flex: 1;
		min-height: 0;
		overflow: auto;
	}
	.metadata-fields > p {
		margin-top: 6px;
	}
	.cover-picker {
		position: relative;
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: center;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
		width: 260px;
		height: 260px;
		margin: 25px auto 32px;
		border-radius: var(--musify-radius-large);
		background: var(--musify-color-bg-image-placeholder);
		overflow: hidden;
		font-size: var(--musify-font-size-medium);
		font-weight: 500;
		line-height: var(--musify-line-height-metric);
	}
	.cover-picker input {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		opacity: 0;
		cursor: pointer;
	}
	.cover-picker:has(input:focus-visible) {
		outline: 2px solid var(--musify-color-accent-primary);
		outline-offset: 2px;
	}
	.cover-picker small {
		font-size: var(--musify-font-size-small);
		font-weight: 400;
		color: var(--musify-color-text-secondary);
		line-height: var(--musify-line-height-large);
	}
	.cover-picker img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.field {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-caption);
		font-weight: 500;
		line-height: var(--musify-line-height-medium);
		letter-spacing: var(--musify-letter-spacing-wide04);
	}
	.field input,
	textarea {
		box-sizing: border-box;
		width: 100%;
		padding: 12px 16px;
		border: 0;
		border-radius: 10px;
		background: var(--musify-color-bg-raised);
		color: var(--musify-color-text-primary);
		font: inherit;
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
		letter-spacing: var(--musify-letter-spacing-normal);
	}
	.field input {
		height: 46px;
	}
	.description {
		margin-top: var(--musify-spacing-large);
	}
	textarea {
		height: 88px;
		resize: vertical;
	}
	.metadata-fields > .edit-note {
		margin-top: var(--musify-spacing-large);
	}
	.actions {
		display: flex;
		flex-shrink: 0;
		justify-content: flex-end;
		gap: 22px;
		margin-top: var(--musify-spacing-large);
	}
	.song-lists {
		display: flex;
		min-width: 0;
		min-height: 0;
		gap: var(--musify-spacing-medium);
	}
	.song-panel {
		display: flex;
		flex: 1;
		flex-direction: column;
		box-sizing: border-box;
		min-height: 0;
		min-width: 0;
		overflow: hidden;
		padding: 16px 24px 0;
		border-radius: var(--musify-radius-large);
		background: var(--musify-color-bg-surface);
	}
	.song-panel > h3 {
		flex: 0 0 36px;
		padding-top: 4px;
		box-sizing: border-box;
		margin-bottom: var(--musify-spacing-medium);
	}
	.song-heading {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: var(--musify-spacing-medium);
		flex-shrink: 0;
		align-items: center;
		min-height: 36px;
		margin-bottom: var(--musify-spacing-medium);
	}
	.search {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-extra-small);
		height: 36px;
		width: 190px;
		flex-shrink: 0;
		max-width: 100%;
		padding: 8px 12px;
		background: var(--musify-color-bg-raised);
		border-radius: 10px;
		color: var(--musify-color-icon-secondary);
	}
	.search input {
		width: 100%;
		min-width: 0;
		border: 0;
		background: transparent;
		color: var(--musify-color-text-primary);
		font: inherit;
		font-size: var(--musify-font-size-small);
	}
	input::placeholder,
	textarea::placeholder {
		color: var(--musify-color-text-secondary);
		opacity: 1;
	}
	@container application (max-width: 1200px) {
		.creation {
			grid-template-columns: minmax(320px, 0.45fr) minmax(0, 1fr);
			min-width: 0;
		}
	}
</style>
