<script lang="ts">
	import { goto } from '$app/navigation';
	import Icon from '@iconify/svelte';
	import chevronRightRoundedIcon from '@iconify-icons/material-symbols/chevron-right-rounded';
	import searchIcon from '@iconify-icons/material-symbols/search';
	import uploadIcon from '@iconify-icons/material-symbols/cloud-upload-rounded';
	import { onDestroy, untrack } from 'svelte';

	import { PLACEHOLDER_TRACKS } from '#lib/data/placeholders';
	import { Streamed } from '#lib/utils/streamed.svelte.ts';
	import LoadingStatus from '#lib/components/ui/LoadingStatus.svelte';
	import LoadError from '#lib/components/ui/LoadError.svelte';
	import AlbumSongTable from '#lib/components/albums/AlbumSongTable.svelte';
	import AlbumTrackSelection from '#lib/components/albums/AlbumTrackSelection.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import { MAX_DESCRIPTION_LENGTH_CHARACTERS, MAX_TITLE_LENGTH_CHARACTERS } from '#lib/data/limits';
	import { describeCollectionCover } from '#lib/data/playlists';
	import { filterTracks } from '#lib/data/tracks';
	import { saveAlbumDraft } from '#lib/albums/save';
	import { MutationError } from '#lib/utils/mutation';
	import { ObjectUrlPreview } from '#lib/utils/object-url-preview.svelte.ts';
	import type { CatalogTrack } from '#lib/types/music';
	import { resolveHref } from '#lib/utils/resolve-href';

	type Props = {
		/** The album to change. Without it, the form creates a new one. */
		original?: {
			id: string;
			title: string;
			description: string | null;
			coverSrc?: string;
			tracks: readonly CatalogTrack[];
		};
		/** The viewer's processed songs, which are the ones an album can take. */
		songs: CatalogTrack[] | PromiseLike<CatalogTrack[]>;
	};

	let { original, songs }: Props = $props();

	const lifetime = new AbortController();

	onDestroy(() => {
		lifetime.abort();
	});

	let title = $state(untrack(() => original?.title ?? ''));
	let description = $state(untrack(() => original?.description ?? ''));
	let query = $state('');
	let cover = $state<File | null>(null);
	const coverPreview = new ObjectUrlPreview();
	let addedIds = $state<string[]>(untrack(() => original?.tracks.map(({ id }) => id) ?? []));

	let isSaving = $state(false);
	let isLocked = $state(false);
	let message = $state('');

	let mobileStep = $state<1 | 2>(1);

	const heading = $derived(original ? 'Edit album' : 'Create album');
	const submitLabel = $derived(original ? 'Save changes' : 'Create album');
	const exitHref = $derived(
		resolveHref(original ? `/albums/${encodeURIComponent(original.id)}` : '/albums')
	);
	const coverSrc = $derived(coverPreview.url ?? original?.coverSrc);
	// Only a new album needs one: an existing album keeps the cover it has.
	const isCoverMissing = $derived(!original && !cover);

	const uploaded = new Streamed(() => songs);
	// An album can hold a song that is being processed again, which is not among the offered ones.
	const tracks = $derived.by(() => {
		const offered = uploaded.value ?? (uploaded.isPending ? PLACEHOLDER_TRACKS : []);
		const current = original?.tracks ?? [];

		return [...current, ...offered.filter(({ id }) => !current.some((track) => track.id === id))];
	});
	const available = $derived(
		filterTracks(tracks, query).filter((track) => !addedIds.includes(track.id))
	);
	const added = $derived(addedIds.flatMap((id) => tracks.filter((track) => track.id === id)));

	function chooseCover(event: Event) {
		const selected = (event.currentTarget as HTMLInputElement).files?.[0];
		if (!selected) {
			return;
		}

		try {
			describeCollectionCover(selected);
			cover = selected;
			coverPreview.show(selected);
			message = '';
		} catch (failure) {
			message = failure instanceof Error ? failure.message : 'Invalid cover.';
		}
	}

	function describeFailedSongs(count: number) {
		return original
			? `The album was saved, but ${count} song changes were not confirmed. Reload the page before trying again.`
			: `The album was created, but ${count} song additions were not confirmed. Check Albums; do not recreate it.`;
	}

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (isSaving || isLocked || isCoverMissing) {
			return;
		}

		isSaving = true;
		message = '';
		try {
			const result = await saveAlbumDraft({
				request: fetch,
				draft: { title, description, cover, trackIds: addedIds },
				albumId: original?.id,
				signal: lifetime.signal
			});
			isLocked = true;
			if (result.failedTrackIds.length) {
				message = describeFailedSongs(result.failedTrackIds.length);
			} else {
				await goto(exitHref, { invalidateAll: true });
			}
		} catch (failure) {
			isLocked = failure instanceof MutationError && failure.isUncertain;
			message = failure instanceof Error ? failure.message : 'The album could not be saved.';
		} finally {
			isSaving = false;
		}
	}
</script>

<svelte:head><title>{heading} - Musify</title></svelte:head>

{#if uploaded.isPending}
	<LoadingStatus label="Loading your songs" />
{/if}
<div data-page-content class="create-page">
	<PageHeader
		title={heading}
		description={original
			? 'Change the details and the songs of the album.'
			: 'Complete the details and choose the songs for the album.'}
	/>
	<form class="creation" onsubmit={submit}>
		<section class="metadata">
			<div class="metadata-fields">
				<h3>Album details</h3>
				<p>Add a cover and the main details.</p>
				<label class="cover-picker"
					><input
						type="file"
						accept="image/jpeg,image/png"
						required={isCoverMissing}
						disabled={isSaving || isLocked}
						onchange={chooseCover}
					/>{#if coverSrc}<img src={coverSrc} alt="Selected album cover" />{:else}<span
							>Add cover</span
						><small>JPG or PNG - Up to 10 MB</small>{/if}</label
				>
				<label class="field"
					>ALBUM TITLE *<input
						bind:value={title}
						required
						maxlength={MAX_TITLE_LENGTH_CHARACTERS}
						placeholder="Enter the album title…"
						disabled={isSaving || isLocked}
					/></label
				>
				<label class="field description"
					>DESCRIPTION<textarea
						bind:value={description}
						maxlength={MAX_DESCRIPTION_LENGTH_CHARACTERS}
						placeholder="Tell us about this album…"
						disabled={isSaving || isLocked}></textarea></label
				>
				{#if !original}<p class="edit-note">You can edit these details later.</p>{/if}
			</div>
			<div class="actions">
				<Button
					type="submit"
					size="medium"
					label={submitLabel}
					disabled={isSaving || isLocked}
				/><Button
					variant="secondary"
					surface="on-raised"
					size="medium"
					label="Cancel"
					disabled={isSaving}
					onclick={() => goto(exitHref)}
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
						><Icon icon={searchIcon} aria-hidden="true" /><input
							bind:value={query}
							placeholder="Search by name"
							aria-label="Search available songs"
						/></label
					>
				</div>
				{#if uploaded.errorMessage}
					<LoadError message={uploaded.errorMessage} />
				{:else if tracks.length > 0}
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
							onAction={() => void goto(resolveHref('/upload'))}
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

{#if uploaded.value && tracks.length === 0}
	<div class="mobile-creation no-songs">
		<header class="mobile-nav">
			<a class="back-link" href={resolveHref('/albums')} aria-label="Back to albums">
				<Icon icon={chevronRightRoundedIcon} aria-hidden="true" />
			</a>
			<h2>{heading}</h2>
			<span></span>
		</header>
		<div class="mobile-no-songs">
			<EmptyState
				title="No songs available"
				description="Upload songs to create an album."
				icon={uploadIcon}
				actionLabel="Upload songs"
				onAction={() => void goto(resolveHref('/upload'))}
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
				<a href={exitHref}>Cancel</a>
				<h2>{heading}</h2>
				<span></span>
			{:else}
				<button
					class="back-button"
					type="button"
					onclick={() => (mobileStep = 1)}
					aria-label="Back"
				>
					<Icon icon={chevronRightRoundedIcon} aria-hidden="true" />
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
						{#if coverSrc}<img src={coverSrc} alt="Selected album cover" />{:else}<Icon
								icon={uploadIcon}
								class="mobile-cover-icon"
								aria-hidden="true"
							/><span>Add cover</span><small>JPG/PNG · 10 MB</small>{/if}
					</label>
					<div class="mobile-fields">
						<label
							>Album title<input
								bind:value={title}
								maxlength={MAX_TITLE_LENGTH_CHARACTERS}
								placeholder="Enter the album title…"
								disabled={isSaving || isLocked}
							/></label
						>
						<label
							>Description<textarea
								bind:value={description}
								maxlength={MAX_DESCRIPTION_LENGTH_CHARACTERS}
								placeholder="Tell us about this album…"
								disabled={isSaving || isLocked}></textarea></label
						>
					</div>
					{#if !original}<p>You can edit these details later.</p>{/if}
				</div>
				<button type="button" class="mobile-submit" onclick={() => (mobileStep = 2)}
					>Choose songs</button
				>
			{:else}
				{#if uploaded.errorMessage}
					<LoadError message={uploaded.errorMessage} />
				{:else}
					<AlbumTrackSelection
						{tracks}
						selectedIds={addedIds}
						bind:query
						disabled={isSaving || isLocked}
						onSelectionChange={(ids) => (addedIds = ids)}
					/>
				{/if}
				{#if message}<p role="status">{message}</p>{/if}
				<button
					type="submit"
					class="mobile-submit"
					disabled={isSaving || isLocked || isCoverMissing || !title.trim()}>{submitLabel}</button
				>
			{/if}
		</form>
	</div>
{/if}

<style>
	.create-page,
	.mobile-creation {
		--musify-album-create-desktop-padding-inline: var(--musify-page-gutter-desktop);
		--musify-album-create-input-border-radius: 10px;
		--musify-album-create-text-input-height: 46px;
		--musify-album-create-description-height: 88px;
		--musify-album-create-mobile-nav-height: 72px;
		--musify-album-create-mobile-nav-side-column-width: 56px;
		--musify-album-create-mobile-action-width: 56px;
		--musify-album-create-mobile-back-button-size: 48px;
		--musify-album-create-mobile-input-height: var(--musify-field-height-compact);
		--musify-album-create-mobile-cover-size: 144px;
		--musify-album-create-mobile-description-min-height: 160px;
		--musify-album-create-mobile-submit-height: 48px;
		--musify-album-create-mobile-form-max-width: 840px;
		--musify-album-create-mobile-nav-max-width: 888px;
		--musify-album-create-cover-picker-min-size: 176px;
		--musify-album-create-cover-picker-max-size: 294px;
		--musify-album-create-search-field-height: 36px;
		--musify-album-create-search-field-width: 190px;
		--musify-album-create-search-input-height: 18px;
		--musify-album-create-search-icon-size: 16px;
		--musify-album-create-search-optical-inset: -4px;
		--musify-album-create-metadata-column-min-width: 280px;
		--musify-album-create-action-gap: 22px;
		--musify-album-create-edit-note-gap: 6px;
		--musify-album-create-song-heading-height: 36px;
		--musify-album-create-song-heading-padding-top: 4px;
	}
	.mobile-creation {
		display: none;
	}
	.create-page {
		--musify-scrollbar-top-inset: 0px;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		height: 100%;
		flex: 1;
		min-height: 0;
		overflow: auto;
		padding: 0 var(--musify-album-create-desktop-padding-inline) 0;
	}
	@container application (min-width: 1025px) {
		:global([data-app-shell] .content-panel > [data-page-content].create-page) {
			gap: var(--musify-spacing-medium);
			margin: 0;
			padding: var(--musify-spacing-compact);
			overflow: hidden;
		}

		:global([data-app-shell] .content-panel > .create-page > .creation) {
			flex: 1 1 0;
		}
	}
	h3,
	p {
		margin: 0;
	}
	h3 {
		font-size: var(--musify-font-size-heading-medium);
		font-weight: var(--musify-font-weight-semi-bold);
		line-height: var(--musify-line-height-size28);
		letter-spacing: var(--musify-letter-spacing-tight02);
	}
	p {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
	}
	.creation {
		/* Center the 6px rail in the 24px right inset without narrowing content. */
		display: grid;
		flex: 1 1 auto;
		--musify-album-create-scrollbar-center-offset: 15px;
		--musify-album-create-metadata-column-width: 430px;
		grid-template-columns: var(--musify-album-create-metadata-column-width) minmax(0, 1fr);
		grid-template-rows: minmax(0, 1fr);
		gap: var(--musify-spacing-large);
		min-height: 0;
		min-width: 0;
	}
	.metadata {
		display: flex;
		flex-direction: column;
		box-sizing: border-box;
		min-height: 0;
		border-radius: var(--musify-radius-large);
		background: var(--musify-color-bg-raised);
		padding: var(--musify-spacing-large);
		overflow-x: hidden;
		overflow-y: auto;
		overscroll-behavior: contain;
	}
	.metadata-fields {
		display: flex;
		flex-direction: column;
		flex: 1 0 auto;
		min-height: min-content;
		container-type: inline-size;
		overflow: visible;
	}
	.metadata-fields > p {
		margin-top: var(--musify-album-create-edit-note-gap);
	}
	.cover-picker {
		position: relative;
		box-sizing: border-box;
		display: flex;
		align-self: center;
		flex: 1 0 var(--musify-album-create-cover-picker-min-size);
		align-items: center;
		justify-content: center;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
		width: auto;
		min-width: min(var(--musify-album-create-cover-picker-min-size), 100cqi);
		max-width: 100%;
		min-height: min(var(--musify-album-create-cover-picker-min-size), 100cqi);
		max-height: min(var(--musify-album-create-cover-picker-max-size), 100cqi);
		aspect-ratio: 1;
		margin: var(--musify-spacing-large) auto;
		border-radius: var(--musify-radius-large);
		background: var(--musify-color-bg-image-placeholder);
		overflow: hidden;
		font-weight: var(--musify-font-weight-medium);
	}
	.cover-picker > span {
		max-width: calc(100% - var(--musify-spacing-large));
		font-size: var(--musify-font-size-medium);
		line-height: var(--musify-line-height-metric);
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
		outline: var(--musify-focus-ring-width) solid var(--musify-color-accent-primary);
		outline-offset: var(--musify-focus-ring-offset);
	}
	.cover-picker small {
		max-width: calc(100% - var(--musify-spacing-large));
		font-size: var(--musify-font-size-small);
		font-weight: var(--musify-font-weight-regular);
		color: var(--musify-color-text-secondary);
		line-height: var(--musify-line-height-large);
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
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-medium);
		letter-spacing: var(--musify-letter-spacing-wide04);
	}
	.field input,
	textarea {
		box-sizing: border-box;
		width: 100%;
		padding: var(--musify-spacing-small) var(--musify-spacing-medium);
		border: 0;
		border-radius: var(--musify-album-create-input-border-radius);
		background: var(--musify-color-bg-on-raised);
		color: var(--musify-color-text-primary);
		font: inherit;
		font-size: var(--musify-font-size-small);
		font-weight: var(--musify-font-weight-regular);
		line-height: var(--musify-line-height-large);
		letter-spacing: var(--musify-letter-spacing-normal);
	}
	.field input {
		height: var(--musify-album-create-text-input-height);
	}
	.description {
		margin-top: var(--musify-spacing-large);
	}
	textarea {
		height: var(--musify-album-create-description-height);
		resize: none;
	}
	.metadata-fields > .edit-note {
		margin-top: var(--musify-spacing-large);
	}
	.actions {
		display: flex;
		flex-shrink: 0;
		justify-content: flex-end;
		gap: var(--musify-album-create-action-gap);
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
		overflow-x: hidden;
		overflow-y: auto;
		overscroll-behavior: contain;
		padding: var(--musify-spacing-large);
		border-radius: var(--musify-radius-large);
		background: var(--musify-color-bg-raised);
	}
	.song-panel > h3 {
		flex: 0 0 var(--musify-album-create-song-heading-height);
		padding-top: var(--musify-album-create-song-heading-padding-top);
		box-sizing: border-box;
		margin-bottom: var(--musify-spacing-medium);
	}
	.no-available-songs {
		--musify-empty-state-height: 100%;
		--musify-empty-state-padding: var(--musify-spacing-large);
		--musify-empty-state-gap: var(--musify-spacing-medium);
		display: flex;
		flex: 1;
		min-height: 0;
		align-items: center;
	}
	.song-heading {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: var(--musify-spacing-medium);
		flex-shrink: 0;
		align-items: center;
		min-height: var(--musify-album-create-song-heading-height);
		margin-bottom: var(--musify-spacing-medium);
	}
	.search {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-extra-small);
		height: var(--musify-album-create-search-field-height);
		width: var(--musify-album-create-search-field-width);
		flex-shrink: 0;
		max-width: 100%;
		margin-right: var(--musify-album-create-search-optical-inset, -4px);
		padding: var(--musify-spacing-extra-small) var(--musify-spacing-small);
		background: var(--musify-color-bg-on-raised);
		border-radius: var(--musify-album-create-input-border-radius);
		color: var(--musify-color-icon-secondary);
	}
	.search input {
		box-sizing: border-box;
		flex: 1;
		width: auto;
		min-width: 0;
		height: var(--musify-album-create-search-input-height);
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--musify-color-text-primary);
		font: inherit;
		font-size: var(--musify-font-size-extra-small);
		line-height: var(--musify-line-height-heading-small);
	}
	.search :global(svg) {
		flex: 0 0 var(--musify-album-create-search-icon-size);
		width: var(--musify-album-create-search-icon-size);
		height: var(--musify-album-create-search-icon-size);
	}
	input::placeholder,
	textarea::placeholder {
		color: var(--musify-color-text-secondary);
		opacity: 1;
	}
	@container application (max-width: 1440px) {
		.creation {
			grid-template-columns:
				minmax(var(--musify-album-create-metadata-column-min-width), 1fr)
				minmax(0, 2fr);
			min-width: 0;
		}
	}
	@container application (max-width: 600px) {
		.create-page {
			display: none;
		}
		.mobile-creation {
			position: fixed;
			inset: 0;
			z-index: var(--musify-z-index-fullscreen-flow);
			display: flex;
			flex-direction: column;
			overflow: auto;
			background: var(--musify-color-bg-base);
			color: var(--musify-color-text-primary);
		}
		.mobile-nav {
			display: grid;
			grid-template-columns:
				var(--musify-album-create-mobile-nav-side-column-width) 1fr
				var(--musify-album-create-mobile-nav-side-column-width);
			align-items: center;
			flex: 0 0 var(--musify-album-create-mobile-nav-height);
			padding: 0 var(--musify-page-gutter);
		}
		.no-songs .mobile-nav {
			flex-basis: var(--musify-album-create-mobile-nav-height);
			padding: 0 var(--musify-page-gutter);
		}
		.mobile-nav h2 {
			margin: 0;
			text-align: center;
			font-size: var(--musify-font-size-heading-small);
			font-weight: var(--musify-font-weight-semi-bold);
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
			width: var(--musify-album-create-mobile-action-width);
			height: var(--musify-album-create-mobile-back-button-size);
			color: var(--musify-color-text-primary);
			font-weight: var(--musify-font-weight-medium);
			line-height: var(--musify-line-height-heading-small);
		}
		.mobile-nav .back-link,
		.mobile-nav .back-button {
			display: grid;
			place-items: center;
			width: var(--musify-album-create-mobile-back-button-size);
			height: var(--musify-album-create-mobile-back-button-size);
			border-radius: var(--musify-radius-fully-rounded);
			font-size: inherit;
			color: var(--musify-color-icon-secondary);
		}
		.mobile-nav .back-link:hover,
		.mobile-nav .back-button:hover {
			background: var(--musify-section-background, var(--musify-color-bg-surface));
		}
		.mobile-nav .back-link :global(svg),
		.mobile-nav .back-button :global(svg) {
			width: var(--musify-icon-size-default);
			height: var(--musify-icon-size-default);
			transform: rotate(180deg);
		}
		.mobile-no-songs {
			--musify-empty-state-height: 100%;
			--musify-empty-state-padding: 0;
			--musify-empty-state-gap: var(--musify-spacing-medium);
			--musify-empty-state-action-height: var(--musify-album-create-mobile-submit-height);
			--musify-button-width: 100%;
			display: flex;
			flex: 1;
			min-height: 0;
			padding: var(--musify-spacing-medium) var(--musify-page-gutter)
				var(--musify-spacing-extra-large);
		}
		.mobile-form {
			display: flex;
			flex: 1;
			flex-direction: column;
			min-height: 0;
			padding: 0 var(--musify-page-gutter) var(--musify-spacing-extra-large);
		}
		.mobile-details {
			display: flex;
			flex: 1;
			flex-direction: column;
			gap: var(--musify-spacing-large);
			min-height: 0;
			overflow-y: auto;
		}
		.mobile-details p {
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
			flex: 0 0 var(--musify-album-create-mobile-cover-size);
			width: var(--musify-album-create-mobile-cover-size);
			flex-direction: column;
			align-items: center;
			justify-content: center;
			gap: var(--musify-spacing-extra-small);
			overflow: hidden;
			border-radius: var(--musify-radius-large);
			background: var(--musify-color-bg-surface);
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
			line-height: var(--musify-line-height-large);
		}
		.mobile-cover-picker span {
			color: var(--musify-color-text-primary);
			font-size: var(--musify-font-size-medium);
			font-weight: var(--musify-font-weight-medium);
			line-height: var(--musify-line-height-metric);
		}
		:global(.mobile-cover-icon) {
			flex: 0 0 var(--musify-icon-size-default);
			width: var(--musify-icon-size-default);
			height: var(--musify-icon-size-default);
			color: var(--musify-color-icon-secondary);
		}
		.mobile-fields {
			display: flex;
			flex-direction: column;
			gap: var(--musify-spacing-large);
			padding: var(--musify-spacing-medium);
			border-radius: var(--musify-radius-large);
			background: var(--musify-section-background, var(--musify-color-bg-surface));
		}
		.mobile-fields label {
			display: flex;
			flex-direction: column;
			gap: var(--musify-spacing-extra-small);
			color: var(--musify-color-text-secondary);
			font-size: var(--musify-font-size-label);
			font-weight: var(--musify-font-weight-medium);
			line-height: var(--musify-line-height-heading-small);
		}
		.mobile-fields input,
		.mobile-fields textarea {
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
			height: var(--musify-album-create-mobile-input-height);
			padding: var(--musify-spacing-small) var(--musify-spacing-medium);
			font-size: var(--musify-font-size-small);
			font-weight: var(--musify-font-weight-regular);
			line-height: var(--musify-line-height-large);
		}
		.mobile-fields textarea {
			min-height: var(--musify-album-create-mobile-description-min-height);
			padding: var(--musify-spacing-medium);
			font-size: var(--musify-font-size-small);
			font-weight: var(--musify-font-weight-regular);
			line-height: var(--musify-line-height-large);
			resize: none;
		}
		.mobile-submit {
			flex: 0 0 var(--musify-album-create-mobile-submit-height);
			margin-top: var(--musify-spacing-medium);
			width: 100%;
			border: 0;
			border-radius: var(--musify-radius-fully-rounded);
			background: var(--musify-color-accent-primary);
			color: var(--musify-color-text-on-accent);
			font: inherit;
			font-size: var(--musify-font-size-navigation);
			font-weight: var(--musify-font-weight-medium);
			line-height: var(--musify-line-height-large);
		}
		.mobile-submit:disabled {
			opacity: var(--musify-disabled-opacity);
		}
		.create-page {
			padding: var(--musify-spacing-medium) var(--musify-page-gutter) var(--musify-spacing-large);
		}
	}

	/* Tablet: the desktop sections stack in one column, below the full-screen mobile flow. */
	@container application (min-width: 601px) and (max-width: 1024px) {
		.create-page {
			--musify-album-create-tablet-gap: 20px;
			--musify-album-create-tablet-cover-size: 178px;
			padding: 0 var(--musify-page-gutter) var(--musify-spacing-large);
		}
		.creation {
			display: flex;
			flex: 0 0 auto;
			flex-direction: column;
			gap: var(--musify-album-create-tablet-gap);
		}
		.metadata {
			display: grid;
			grid-template-columns: var(--musify-album-create-tablet-cover-size) minmax(0, 1fr);
			column-gap: var(--musify-spacing-large);
			align-items: start;
			overflow: visible;
		}
		.metadata-fields {
			display: contents;
		}
		.metadata h3,
		.metadata-fields > p:not(.edit-note),
		.metadata > p[role='status'] {
			grid-column: 1 / -1;
		}
		.cover-picker {
			grid-column: 1;
			grid-row: 3 / span 3;
			flex: none;
			align-self: start;
			width: var(--musify-album-create-tablet-cover-size);
			min-width: 0;
			min-height: 0;
			max-height: none;
			margin: var(--musify-spacing-medium) 0 0;
		}
		.field,
		.metadata-fields > .edit-note,
		.actions {
			grid-column: 2;
		}
		.field {
			margin-top: var(--musify-spacing-medium);
		}
		.description {
			margin-top: var(--musify-spacing-small);
		}
		.metadata-fields > .edit-note {
			grid-row: 6;
			align-self: center;
			margin-top: var(--musify-spacing-small);
		}
		.actions {
			grid-row: 6;
			justify-self: end;
			margin-top: var(--musify-spacing-small);
		}
		.song-lists {
			flex-direction: column;
			gap: var(--musify-album-create-tablet-gap);
		}
		.metadata,
		.song-panel {
			background: var(--musify-color-bg-surface);
		}
		.field input,
		textarea,
		.search,
		.actions :global(button[data-surface='on-raised']) {
			background: var(--musify-color-bg-raised);
		}
		.song-panel {
			flex: 0 0 auto;
			max-height: 294px;
		}
	}
</style>
