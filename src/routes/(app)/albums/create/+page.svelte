<script lang="ts">
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import Icon from '@iconify/svelte';
	import CloudUploadOutlineRounded from '@iconify-svelte/material-symbols/cloud-upload-outline-rounded';
	import ChevronRightIcon from '@iconify-svelte/material-symbols/chevron-right-rounded';
	import searchIcon from '@iconify-icons/ant-design/search-outlined';
	import uploadIcon from '@iconify-icons/ant-design/cloud-upload-outlined';
	import Button from '#lib/components/ui/Button.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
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
	let addedIds = $state<string[]>([]);
	let isSaving = $state(false);
	let isLocked = $state(false);
	let message = $state('');
	let mobileStep = $state<1 | 2>(1);
	let mobileSelectionInitialized = $state(false);
	const albumsHref = $derived(
		'/albums' + (page.url.searchParams.get('theme') === 'light' ? '?theme=light' : '')
	);
	const uploadHref = $derived(
		'/upload' + (page.url.searchParams.get('theme') === 'light' ? '?theme=light' : '')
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

	function chooseSongs() {
		if (data.isIllustrative && !mobileSelectionInitialized) {
			addedIds = data.tracks.slice(0, 2).map((track) => track.id);
		}
		mobileSelectionInitialized = true;
		mobileStep = 2;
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
					disabled={isSaving || isLocked}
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
				{#if data.tracks.length > 0}
					<AlbumSongTable
						tracks={available}
						action="Add"
						disabled={isSaving || isLocked}
						onSelect={(id) => {
							addedIds = [...addedIds, id];
						}}
					/>
				{:else}
					<div class="no-available-songs">
						<EmptyState
							title="No songs available"
							description="Upload songs to create an album."
							icon={uploadIcon}
							actionLabel="Upload songs"
							actionHref={uploadHref}
							actionSize="large"
							centered
							badgeTone="raised"
						/>
					</div>
				{/if}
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

{#if data.tracks.length === 0}
	<div class="mobile-creation no-songs">
		<header class="mobile-nav">
			<a class="back-link" href={albumsHref} aria-label="Back to albums">
				<ChevronRightIcon width="24" height="24" aria-hidden="true" />
			</a>
			<h2>Create album</h2>
			<span></span>
		</header>
		<div class="mobile-no-songs">
			<EmptyState
				title="No songs available"
				description="Upload songs to create an album."
				icon={uploadIcon}
				actionLabel="Upload songs"
				actionHref={uploadHref}
				actionSize="large"
				centered
				badgeTone="raised"
			/>
		</div>
	</div>
{:else}
	<div class="mobile-creation">
		<header class="mobile-nav" class:select-nav={mobileStep === 2}>
			{#if mobileStep === 1}
				<a href={albumsHref}>Cancel</a>
				<h2>Create album</h2>
				<span></span>
			{:else}
				<button
					class="back-button"
					type="button"
					onclick={() => (mobileStep = 1)}
					aria-label="Back"
				>
					<ChevronRightIcon width="24" height="24" aria-hidden="true" />
				</button>
				<h2>Choose songs</h2>
				<span></span>
			{/if}
		</header>
		<form class="mobile-form" onsubmit={submit}>
			{#if mobileStep === 1}
				<div class="mobile-details">
					<p>Step 1 of 2 · Add album details.</p>
					<label class="mobile-cover-picker">
						<input
							type="file"
							accept="image/jpeg,image/png"
							onchange={chooseCover}
							disabled={isSaving || isLocked}
						/>
						{#if coverPreview}<img src={coverPreview} alt="Selected album cover" />{:else}<CloudUploadOutlineRounded
								class="mobile-cover-icon"
								width="24"
								height="24"
							/><span>Add cover</span><small>JPG/PNG · 10 MB</small>{/if}
					</label>
					<div class="mobile-fields">
						<label
							>Album title<input
								bind:value={title}
								maxlength="200"
								placeholder="Enter the album title"
								disabled={isSaving || isLocked}
							/></label
						>
						<label
							>Description<textarea
								bind:value={description}
								maxlength="256"
								placeholder="Tell us about this album..."
								disabled={isSaving || isLocked}></textarea></label
						>
					</div>
					<p>You can edit these details later.</p>
				</div>
				<button type="button" class="mobile-submit" onclick={chooseSongs}
					>Choose songs</button
				>
			{:else}
				<div class="mobile-select">
					<p>Step 2 of 2 · {addedIds.length} {addedIds.length === 1 ? 'song' : 'songs'} selected</p>
					<label class="mobile-search"
						><Icon icon={searchIcon} width="20" height="20" /><input
							bind:value={query}
							placeholder="Search songs"
							aria-label="Search songs"
						/></label
					>
					<div class="mobile-track-list">
						{#each data.tracks.filter((track) => `${track.title} ${track.artist}`
								.toLowerCase()
								.includes(query.toLowerCase())) as track (track.id)}
							<label class="mobile-track"
								><span class="mobile-track-cover"></span><span class="mobile-track-title"
									>{track.title}</span
								><input
									type="checkbox"
									checked={addedIds.includes(track.id)}
									disabled={isSaving || isLocked}
									onchange={(event) => {
										addedIds = event.currentTarget.checked
											? [...addedIds, track.id]
											: addedIds.filter((id) => id !== track.id);
									}}
								/></label
							>
						{/each}
					</div>
				</div>
				{#if message}<p role="status">{message}</p>{/if}
				<button
					type="submit"
					class="mobile-submit"
					disabled={
						isSaving || isLocked || (!data.isIllustrative && (!cover || !title.trim()))
					}
					>Create album</button
				>
			{/if}
		</form>
	</div>
{/if}

<style>
	.mobile-creation {
		display: none;
	}
	.create-page {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		height: 100%;
		flex: 1;
		min-height: 0;
		overflow: hidden;
		padding: 17px 38px 0;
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
		/* Center the 6px rail in the 24px right inset without narrowing the content. */
		--album-scrollbar-center-offset: 15px;
		--album-scrollbar-content-inset: 9px;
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
		display: flex;
		flex-direction: column;
		flex: 1;
		min-height: 0;
		margin-right: calc(-1 * var(--album-scrollbar-center-offset));
		padding-right: var(--album-scrollbar-content-inset);
		container-type: inline-size;
		overflow: auto;
	}
	.metadata-fields > p {
		margin-top: 6px;
	}
	.cover-picker {
		position: relative;
		box-sizing: border-box;
		display: flex;
		align-self: center;
		flex: 1 1 294px;
		align-items: center;
		justify-content: center;
		flex-direction: column;
		gap: clamp(4px, 2.72cqi, var(--musify-spacing-extra-small));
		width: auto;
		min-width: min(176px, 100cqi);
		max-width: 100%;
		min-height: min(176px, 100cqi);
		max-height: min(100%, 100cqi);
		aspect-ratio: 1;
		margin: 25px auto 32px;
		transform: translateX(-3px);
		container-type: inline-size;
		border-radius: var(--musify-radius-large);
		background: var(--musify-color-bg-image-placeholder);
		overflow: hidden;
		font-weight: 500;
	}
	.cover-picker > span {
		max-width: calc(100% - 24px);
		font-size: clamp(12px, 5.44cqi, var(--musify-font-size-medium));
		line-height: clamp(18px, 8.16cqi, var(--musify-line-height-metric));
		text-align: center;
		overflow-wrap: anywhere;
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
		max-width: calc(100% - 24px);
		font-size: clamp(10px, 4.76cqi, var(--musify-font-size-small));
		font-weight: 400;
		color: var(--musify-color-text-secondary);
		line-height: clamp(14px, 6.8cqi, var(--musify-line-height-large));
		text-align: center;
		overflow-wrap: anywhere;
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
		resize: none;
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
		gap: var(--musify-spacing-large);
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
	.no-available-songs {
		display: flex;
		flex: 1;
		min-height: 0;
		align-items: center;
	}
	.no-available-songs :global(.empty-state) {
		height: 100%;
		padding: var(--musify-spacing-large);
		gap: var(--musify-spacing-medium);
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
		margin-right: -4px;
		padding: 8px 12px;
		background: var(--musify-color-bg-raised);
		border-radius: 10px;
		color: var(--musify-color-icon-secondary);
	}
	.search input {
		box-sizing: border-box;
		flex: 1;
		width: auto;
		min-width: 0;
		height: 18px;
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--musify-color-text-primary);
		font: inherit;
		font-size: var(--musify-font-size-body-compact);
		line-height: var(--musify-line-height-heading-small);
	}
	.search :global(svg) {
		flex: 0 0 16px;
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
	@container application (max-width: 1024px) {
		.create-page {
			display: none;
		}
		.mobile-creation {
			position: fixed;
			inset: 0;
			z-index: 90;
			display: flex;
			flex-direction: column;
			background: var(--musify-color-bg-base);
			color: var(--musify-color-text-primary);
		}
		.mobile-nav {
			display: grid;
			grid-template-columns: 56px 1fr 56px;
			align-items: center;
			flex: 0 0 72px;
			padding: 0 var(--musify-spacing-large);
		}
		.no-songs .mobile-nav {
			flex-basis: 72px;
			padding: 0 var(--musify-spacing-large);
		}
		.mobile-nav h2 {
			margin: 0;
			text-align: center;
			font-size: var(--musify-font-size-heading-small);
			font-weight: 600;
			line-height: var(--musify-line-height-metric);
		}
		.mobile-nav.select-nav {
			display: flex;
			flex-direction: row;
			gap: var(--musify-spacing-small);
		}
		.mobile-nav.select-nav h2 {
			flex: 1;
			font-size: var(--musify-font-size-heading-medium);
			line-height: var(--musify-line-height-size28);
			letter-spacing: var(--musify-letter-spacing-tight02);
			text-align: left;
		}
		.mobile-nav a,
		.mobile-nav button {
			padding: 0;
			border: 0;
			background: transparent;
			color: var(--musify-color-text-secondary);
			font: inherit;
			font-size: var(--musify-font-size-label);
			text-decoration: none;
		}
		.mobile-nav > a:not(.back-link) {
			display: grid;
			place-items: center;
			width: 56px;
			height: 48px;
			color: var(--musify-color-text-primary);
			font-weight: 500;
			line-height: 18px;
		}
		.mobile-nav .back-link,
		.mobile-nav .back-button {
			display: grid;
			place-items: center;
			width: 48px;
			height: 48px;
			border-radius: var(--musify-radius-fully-rounded);
			font-size: inherit;
			color: var(--musify-color-icon-secondary);
		}
		.mobile-nav .back-link:hover,
		.mobile-nav .back-button:hover {
			background: var(--musify-color-bg-surface);
		}
		.mobile-nav .back-link :global(svg),
		.mobile-nav .back-button :global(svg) {
			transform: rotate(180deg);
		}
		.mobile-no-songs {
			display: flex;
			flex: 1;
			min-height: 0;
			padding: var(--musify-spacing-medium) var(--musify-spacing-large)
				var(--musify-spacing-extra-large);
		}
		.mobile-no-songs :global(.empty-state) {
			height: 100%;
			padding: 0;
			gap: var(--musify-spacing-medium);
		}
		.mobile-no-songs :global(button) {
			width: 100%;
			height: 48px;
		}
		.mobile-form {
			display: flex;
			flex: 1;
			flex-direction: column;
			min-height: 0;
			padding: 0 var(--musify-spacing-large) var(--musify-spacing-extra-large);
		}
		.mobile-details,
		.mobile-select {
			display: flex;
			flex: 1;
			flex-direction: column;
			gap: var(--musify-spacing-large);
			min-height: 0;
			overflow-y: auto;
		}
		.mobile-details p,
		.mobile-select p {
			margin: 0;
			color: var(--musify-color-text-secondary);
			font-size: var(--musify-font-size-small);
			line-height: var(--musify-line-height-large);
		}
		.mobile-details {
			justify-content: safe center;
			padding-top: var(--musify-spacing-large);
			padding-bottom: var(--musify-spacing-large);
		}
		.mobile-cover-picker {
			display: flex;
			align-self: center;
			flex: 0 0 144px;
			width: 144px;
			flex-direction: column;
			align-items: center;
			justify-content: center;
			gap: var(--musify-spacing-extra-small);
			overflow: hidden;
			border-radius: var(--musify-radius-large);
			background: var(--musify-color-bg-raised);
		}
		.mobile-cover-picker input {
			display: none;
		}
		.mobile-cover-picker img {
			width: 100%;
			height: 100%;
			object-fit: cover;
		}
		.mobile-cover-picker small {
			color: var(--musify-color-text-secondary);
			font-size: var(--musify-font-size-extra-small);
			line-height: 20px;
		}
		.mobile-cover-picker span {
			color: var(--musify-color-text-primary);
			font-size: var(--musify-font-size-medium);
			font-weight: 500;
			line-height: 24px;
		}
		:global(.mobile-cover-icon) {
			flex: 0 0 24px;
			color: var(--musify-color-icon-secondary);
		}
		.mobile-fields {
			display: flex;
			flex-direction: column;
			gap: var(--musify-spacing-large);
			padding: var(--musify-spacing-medium);
			border-radius: var(--musify-radius-large);
			background: var(--musify-color-bg-surface);
		}
		.mobile-fields label {
			display: flex;
			flex-direction: column;
			gap: var(--musify-spacing-extra-small);
			color: var(--musify-color-text-secondary);
			font-size: var(--musify-font-size-label);
			font-weight: 500;
			line-height: 18px;
		}
		.mobile-fields input,
		.mobile-fields textarea,
		.mobile-search {
			box-sizing: border-box;
			width: 100%;
			border: 0;
			border-radius: var(--musify-radius-medium);
			padding: 0 var(--musify-spacing-medium);
			background: var(--musify-color-bg-raised);
			color: var(--musify-color-text-primary);
			font: inherit;
		}
		.mobile-fields input {
			height: 48px;
			padding: 12px var(--musify-spacing-medium);
			font-size: var(--musify-font-size-small);
			font-weight: 400;
			line-height: 20px;
		}
		.mobile-fields textarea {
			min-height: 160px;
			padding: var(--musify-spacing-medium);
			font-size: var(--musify-font-size-small);
			font-weight: 400;
			line-height: 20px;
			resize: none;
		}
		.mobile-submit {
			flex: 0 0 48px;
			margin-top: var(--musify-spacing-medium);
			width: 100%;
			border: 0;
			border-radius: var(--musify-radius-fully-rounded);
			background: var(--musify-color-accent-primary);
			color: var(--musify-color-text-on-accent);
			font: inherit;
			font-size: 15px;
			font-weight: 500;
			line-height: 20px;
		}
		.mobile-submit:disabled {
			opacity: 0.6;
		}
		.mobile-select {
			gap: var(--musify-spacing-extra-small);
			padding-top: 16px;
		}
		.mobile-search {
			display: flex;
			align-items: center;
			gap: var(--musify-spacing-small);
			flex: 0 0 48px;
			background: var(--musify-color-bg-surface);
			color: var(--musify-color-icon-secondary);
		}
		.mobile-search input {
			min-width: 0;
			flex: 1;
			border: 0;
			background: transparent;
			color: var(--musify-color-text-primary);
			font: inherit;
		}
		.mobile-track-list {
			display: flex;
			flex-direction: column;
			gap: var(--musify-spacing-extra-small);
			padding: var(--musify-spacing-extra-small) 0;
		}
		.mobile-track {
			box-sizing: border-box;
			display: flex;
			align-items: center;
			gap: var(--musify-spacing-small);
			min-height: 56px;
			padding: var(--musify-spacing-extra-small);
			border-radius: var(--musify-radius-large);
			background: var(--musify-color-bg-surface);
		}
		.mobile-track-cover {
			flex: 0 0 40px;
			height: 40px;
			overflow: hidden;
			border-radius: var(--musify-radius-small);
			background: var(--musify-color-bg-image-placeholder);
		}
		.mobile-track-title {
			flex: 1;
			min-width: 0;
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
			font-size: var(--musify-font-size-small);
		}
		.mobile-track input {
			appearance: none;
			position: relative;
			box-sizing: border-box;
			width: 20px;
			height: 20px;
			margin: 0 2px 0 0;
			border: 0;
			border-radius: 4px;
			background: #2a2a30;
			cursor: pointer;
		}
		.mobile-track input:checked {
			background: var(--musify-color-accent-primary);
		}
		.mobile-track input:checked::after {
			position: absolute;
			top: 4px;
			left: 6px;
			width: 6px;
			height: 8px;
			border: solid #050506;
			border-width: 0 2px 2px 0;
			content: '';
			transform: rotate(45deg);
		}
		.mobile-track input:focus-visible {
			outline: 2px solid var(--musify-color-accent-primary);
			outline-offset: 2px;
		}
		.create-page {
			padding: var(--musify-spacing-medium) var(--musify-spacing-large) var(--musify-spacing-large);
		}
	}

	@container application (min-width: 768px) and (max-width: 1024px) {
		.mobile-nav {
			box-sizing: border-box;
			align-self: center;
			width: min(100%, 888px);
		}
		.mobile-form {
			box-sizing: border-box;
			align-self: center;
			width: min(100%, 840px);
			margin-inline: auto;
		}
	}
</style>
