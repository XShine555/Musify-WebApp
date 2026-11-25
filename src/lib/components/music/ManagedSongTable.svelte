<script lang="ts">
	import { invalidate } from '$app/navigation';
	import Icon from '@iconify/svelte';
	import addIcon from '@iconify-icons/material-symbols/add-rounded';
	import deleteIcon from '@iconify-icons/material-symbols/delete-outline-rounded';
	import editIcon from '@iconify-icons/material-symbols/edit-outline-rounded';
	import saveIcon from '@iconify-icons/material-symbols/check-rounded';
	import cancelIcon from '@iconify-icons/material-symbols/close-rounded';

	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import Dropdown from '#lib/components/ui/Dropdown.svelte';
	import GenrePill from '#lib/components/catalog/GenrePill.svelte';
	import StatusBadge from '#lib/components/catalog/StatusBadge.svelte';

	import { coverSrcAtSize } from '#lib/data/artwork';
	import { genreDisplayName } from '#lib/data/genre-display';
	import { describeProcessingStatus } from '#lib/data/music';
	import { formatTrackDuration } from '#lib/data/tracks';
	import { isGenre, type GenreOption } from '#lib/data/upload';
	import { saveTrackDraft } from '#lib/tracks/save';

	import type { ManagedTrack } from '#lib/types/music';

	type Props = {
		tracks: readonly ManagedTrack[];
		availableGenres: readonly GenreOption[];
		playbackUnavailable: boolean;
		selectedTrackId: string | null;
		onPlay: (track: ManagedTrack) => void;
		onEdit: (track: ManagedTrack) => void;
		onCloseEdit: () => void;
	};

	let {
		tracks,
		availableGenres,
		playbackUnavailable,
		selectedTrackId,
		onPlay,
		onEdit,
		onCloseEdit
	}: Props = $props();
	let editedTitle = $state('');
	let editedGenres = $state<string[]>([]);
	let editedCover = $state<File | null>(null);
	let coverPreview = $state<string | null>(null);
	let isSaving = $state(false);
	let failure = $state('');
	const hasRequiredMetadata = $derived(editedTitle.trim().length > 0 && editedGenres.length > 0);

	function closeEditor() {
		if (!isSaving) {
			onCloseEdit();
		}
	}

	function chooseCover(event: Event) {
		const file = (event.currentTarget as HTMLInputElement).files?.[0];
		if (!file) {
			return;
		}

		editedCover = file;
		const reader = new FileReader();
		reader.onload = () => {
			if (typeof reader.result === 'string') {
				coverPreview = reader.result;
			}
		};

		reader.readAsDataURL(file);
	}

	async function save(track: ManagedTrack) {
		if (isSaving || playbackUnavailable || !hasRequiredMetadata) {
			return;
		}

		isSaving = true;
		failure = '';
		try {
			if (!editedGenres.every(isGenre)) {
				throw new Error('Select valid genres.');
			}

			await saveTrackDraft({
				request: fetch,
				track,
				title: editedTitle,
				genres: editedGenres,
				availableGenres,
				cover: editedCover,
				signal: new AbortController().signal,
				isIllustrative: playbackUnavailable
			});
			await invalidate('app:music');
			onCloseEdit();
		} catch (error) {
			failure = error instanceof Error ? error.message : 'The song could not be saved.';
		} finally {
			isSaving = false;
		}
	}

	const genreDropdownOptions = $derived(
		availableGenres.map((option) => ({
			value: option.genre,
			label: genreDisplayName(option.genre),
			disabled:
				editedGenres.includes(option.genre) ||
				option.incompatibleWith.some((genre) => editedGenres.includes(genre)) ||
				availableGenres.some(
					(other) =>
						editedGenres.includes(other.genre) && other.incompatibleWith.includes(option.genre)
				)
		}))
	);

	const STATUS_TONES = {
		Completed: 'ready',
		Pending: 'pending',
		Processing: 'processing',
		Failed: 'error'
	} as const;

	const dateFormatter = new Intl.DateTimeFormat('en-US', {
		month: 'short',
		day: 'numeric',
		year: 'numeric',
		timeZone: 'UTC'
	});

	function openEditor(track: ManagedTrack) {
		if (isSaving) {
			return;
		}

		editedTitle = track.title;
		editedGenres = [...track.genres];
		editedCover = null;
		coverPreview = null;
		failure = '';
		onEdit(track);
	}

	function canPlay(track: ManagedTrack) {
		return (
			!playbackUnavailable && track.audioStatus === 'Completed' && track.playbackAvailable !== false
		);
	}

	function handleTrackClick(event: MouseEvent, track: ManagedTrack) {
		if (
			event.target instanceof Element &&
			event.target.closest('button, input, select, label, a')
		) {
			return;
		}

		if (canPlay(track)) {
			onPlay(track);
		}
	}

	function handleTrackKeydown(event: KeyboardEvent, track: ManagedTrack) {
		if (event.target !== event.currentTarget || (event.key !== 'Enter' && event.key !== ' ')) {
			return;
		}

		event.preventDefault();

		if (canPlay(track)) {
			onPlay(track);
		}
	}

	function handleCompactPointerUp(event: PointerEvent) {
		if (
			!(event.target instanceof Element) ||
			event.target.closest('button, input, select, label, a')
		) {
			return;
		}

		const row = event.target.closest<HTMLElement>('.compact-row');
		if (!row || row.dataset.playbackAvailable !== 'true') {
			return;
		}

		const track = tracks.find((candidate) => candidate.id === row.dataset.trackId);
		if (track && canPlay(track)) {
			onPlay(track);
		}
	}

	function handleCompactKeydown(event: KeyboardEvent) {
		if (event.key !== 'Enter' && event.key !== ' ') {
			return;
		}

		const row = document.activeElement;
		if (!(row instanceof HTMLElement) || !row.matches('.compact-row')) {
			return;
		}

		const track = tracks.find((candidate) => candidate.id === row.dataset.trackId);
		if (track && canPlay(track)) {
			event.preventDefault();
			onPlay(track);
		}
	}

	function formatAddedDate(createdAt: string | undefined) {
		if (!createdAt || !Number.isFinite(Date.parse(createdAt))) {
			return '';
		}

		return dateFormatter.format(new Date(createdAt));
	}
</script>

{#snippet artwork(track: ManagedTrack, editing: boolean)}
	{#if editing}<label class="cover cover-picker" title="Choose cover artwork">
			<input
				type="file"
				accept="image/jpeg,image/png"
				aria-label="Choose cover artwork"
				disabled={isSaving}
				onchange={chooseCover}
				hidden
			/>
			<CoverImage src={coverPreview ?? coverSrcAtSize(track.coverSrc, 'small')} />
		</label>{:else}<span class="cover"
			><CoverImage src={coverSrcAtSize(track.coverSrc, 'small')} /></span
		>{/if}
{/snippet}
{#snippet genrePicker()}
	<Dropdown
		label="Add genre"
		variant="music"
		options={genreDropdownOptions}
		disabled={isSaving || !genreDropdownOptions.some((option) => !option.disabled)}
		onSelect={(genre) => {
			if (genreDropdownOptions.some((option) => option.value === genre && !option.disabled)) {
				editedGenres = [...editedGenres, genre];
			}
		}}
	>
		{#snippet trigger()}<Icon class="add-genre-icon" icon={addIcon} aria-hidden="true" />{/snippet}
	</Dropdown>
{/snippet}
<svelte:window onpointerup={handleCompactPointerUp} onkeydown={handleCompactKeydown} />

<div class="managed-song-table">
	{#if failure}<p role="alert">{failure}</p>{/if}
	<div class="table-scroll">
		<table aria-label="Your uploaded songs">
			<colgroup>
				<col class="cover-column" />
				<col class="title-column" />
				<col class="metadata-column" />
				<col class="metadata-column" />
				<col class="metadata-column" />
				<col class="metadata-column" />
				<col class="metadata-column" />
				<col class="actions-column" />
			</colgroup>
			<thead>
				<tr
					><th scope="col">Cover</th><th scope="col">Title</th><th scope="col">Authors</th><th
						scope="col">Genres</th
					><th scope="col">Status</th><th scope="col">Added</th><th scope="col">Duration</th><th
						scope="col"><span class="musify-visually-hidden">Actions</span></th
					></tr
				>
			</thead>
			<tbody>
				{#each tracks as track (track.id)}
					{@const editing = selectedTrackId === track.id}
					<tr
						tabindex={canPlay(track) ? 0 : undefined}
						aria-disabled={!canPlay(track)}
						class:editing
						data-context-menu-kind="track"
						data-track-id={track.id}
						data-track-title={track.title}
						data-track-artist={track.artist}
						data-track-duration={track.durationSeconds}
						data-track-cover={track.coverSrc ?? ''}
						data-playback-available={canPlay(track)}
						onclick={(event) => handleTrackClick(event, track)}
						onkeydown={(event) => handleTrackKeydown(event, track)}
					>
						<td>{@render artwork(track, editing)}</td>
						<td>
							{#if editing}
								<input
									class="title-input"
									aria-label={`Title for ${track.title}`}
									maxlength="200"
									bind:value={editedTitle}
									onkeydown={(event) => {
										if (event.key === 'Escape') {
											closeEditor();
										}
									}}
								/>
							{:else}
								<span class="song-title" title={track.title}>{track.title}</span>
							{/if}
						</td>
						<td class="authors">
							{#if editing}
								<div class="tags">
									<span class="author">{track.artist}</span><button
										class="icon-action add-action"
										type="button"
										aria-label="Add author"
										disabled
										title="Author editing is not supported by the API"
										><Icon class="add-genre-icon" icon={addIcon} /></button
									>
								</div>
							{:else}
								<span class="plain-metadata" title={track.artist}>{track.artist}</span>
							{/if}
						</td>
						<td class="genres">
							{#if editing}
								<div class="tags">
									{#each editedGenres as genre (genre)}<GenrePill
											label={genre}
											variant="neutral-rounded"
											onRemove={() => {
												editedGenres = editedGenres.filter((item) => item !== genre);
											}}
										/>{/each}{@render genrePicker()}
								</div>
							{:else}
								<span class="plain-metadata">{track.genres.map(genreDisplayName).join(', ')}</span>
							{/if}
						</td>
						<td
							><StatusBadge
								label={describeProcessingStatus(track.audioStatus)}
								tone={STATUS_TONES[track.audioStatus]}
								variant="plain"
							/></td
						>
						<td><time datetime={track.createdAt}>{formatAddedDate(track.createdAt)}</time></td>
						<td>{formatTrackDuration(track.durationSeconds)}</td>
						<td>
							<div class="actions">
								{#if editing}
									<button
										class="round-action save-action"
										type="button"
										aria-label="Save changes"
										disabled={isSaving || playbackUnavailable || !hasRequiredMetadata}
										onclick={() => save(track)}
										title={playbackUnavailable
											? 'Illustrative songs cannot be saved.'
											: 'Save song metadata'}
										><Icon class="row-action-icon" icon={saveIcon} /></button
									>
									<button
										class="round-action cancel-action"
										type="button"
										aria-label="Cancel editing"
										disabled={isSaving}
										onclick={closeEditor}><Icon class="row-action-icon" icon={cancelIcon} /></button
									>
								{:else}
									<button
										class="icon-action"
										type="button"
										aria-label={`Edit ${track.title}`}
										onclick={() => openEditor(track)}
										><Icon class="row-action-icon" icon={editIcon} /></button
									>
									<button
										class="icon-action delete-action"
										type="button"
										aria-label={`Delete ${track.title}`}
										disabled
										title="Song deletion interaction is not designed yet"
										><Icon class="row-action-icon" icon={deleteIcon} /></button
									>
								{/if}
							</div>
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
	<div class="compact-header" aria-hidden="true">
		<span class="compact-header-title">Title</span>
		<span>Genres</span>
		<span class="compact-header-status">Status</span>
		<span class="compact-header-duration">Duration</span>
		<span></span>
	</div>
	<div class="compact-list" role="list" aria-label="Your uploaded songs">
		{#each tracks as track (track.id)}
			{@const editing = selectedTrackId === track.id}
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<article
				class="compact-row"
				tabindex={canPlay(track) ? 0 : undefined}
				class:editing
				role="listitem"
				data-context-menu-kind="track"
				data-track-id={track.id}
				data-track-title={track.title}
				data-track-artist={track.artist}
				data-track-duration={track.durationSeconds}
				data-track-cover={track.coverSrc ?? ''}
				data-playback-available={canPlay(track)}
			>
				<div class="compact-primary-line">
					{#if editing}
						<div class="compact-edit-song">
							{@render artwork(track, editing)}
							<div class="compact-song-text">
								<input
									class="title-input"
									aria-label={`Title for ${track.title}`}
									maxlength="200"
									bind:value={editedTitle}
									onkeydown={(event) => {
										if (event.key === 'Escape') {
											closeEditor();
										}
									}}
								/>
								<div class="tags compact-tags">
									<span class="author">{track.artist}</span>
									<button
										class="icon-action add-action"
										type="button"
										aria-label="Add author"
										disabled
										title="Author editing is not supported by the API"
										><Icon class="add-genre-icon" icon={addIcon} /></button
									>
								</div>
							</div>
						</div>
					{:else}
						<div class="compact-song">
							{@render artwork(track, editing)}
							<span class="compact-song-text">
								<span class="song-title" title={track.title}>{track.title}</span>
								<span class="compact-artist" title={track.artist}>{track.artist}</span>
							</span>
						</div>
					{/if}

					<div class="tags compact-tags compact-genres">
						{#each editing ? editedGenres : track.genres as genre (genre)}
							<GenrePill
								label={genre}
								variant="neutral-rounded"
								onRemove={editing
									? () => {
											editedGenres = editedGenres.filter((item) => item !== genre);
										}
									: undefined}
							/>
						{/each}
						{#if editing}{@render genrePicker()}{/if}
					</div>

					<StatusBadge
						label={describeProcessingStatus(track.audioStatus)}
						tone={STATUS_TONES[track.audioStatus]}
						variant="plain"
					/>
					<span class="compact-duration">{formatTrackDuration(track.durationSeconds)}</span>
					<div class="compact-actions">
						{#if editing}
							<button
								class="save"
								type="button"
								disabled={isSaving || playbackUnavailable || !hasRequiredMetadata}
								onclick={() => save(track)}
								title={playbackUnavailable
									? 'Illustrative songs cannot be saved.'
									: 'Save song metadata'}>Save</button
							>
							<button class="cancel" type="button" disabled={isSaving} onclick={closeEditor}
								>Cancel</button
							>
						{:else}
							<button
								class="icon-action"
								type="button"
								aria-label={`Edit ${track.title}`}
								onclick={() => openEditor(track)}
								><Icon class="row-action-icon" icon={editIcon} /></button
							>
							<button
								class="icon-action"
								type="button"
								aria-label={`Delete ${track.title}`}
								disabled
								title="Song deletion interaction is not designed yet"
								><Icon class="row-action-icon" icon={deleteIcon} /></button
							>
						{/if}
					</div>
				</div>

				<div class="compact-meta-line">
					<time datetime={track.createdAt}>{formatAddedDate(track.createdAt)}</time>
				</div>
			</article>
		{/each}
	</div>
</div>

<style>
	.cover-picker {
		cursor: pointer;
	}
	.managed-song-table {
		--musify-managed-song-table-header-height: 40px;
		--musify-managed-song-table-row-height: 72px;
		--musify-managed-song-table-cover-size: 48px;
		--musify-managed-song-table-small-icon-size: 16px;
		--musify-managed-song-table-add-button-size: 24px;
		--musify-managed-song-table-action-icon-size: 16px;
		--musify-managed-song-table-action-button-size: 32px;
		--musify-managed-song-table-title-input-height: 36px;
		--musify-managed-song-table-action-height: 28px;
		--musify-managed-song-table-first-column-padding-inline-start: var(--musify-spacing-medium);
		--musify-managed-song-table-author-padding-block: 6px;
		--musify-managed-song-table-compact-duration-width: 40px;
		--musify-managed-song-table-compact-status-badge-width: 104px;
		--musify-managed-song-table-compact-actions-width: 72px;
		--musify-managed-song-table-compact-meta-indent: 60px;
		--musify-managed-song-table-compact-edit-gap: calc(var(--musify-spacing-minimal) + 2px);
		--musify-genre-pill-neutral-background: var(--musify-color-bg-on-raised);
		--musify-genre-pill-neutral-hover-background: var(--musify-color-bg-on-raised);
		box-sizing: border-box;
		min-width: 0;
		width: 100%;
		container: managed-song-table / inline-size;
	}
	.table-scroll {
		overflow: visible;
	}
	table {
		width: 100%;
		min-width: 0;
		table-layout: fixed;
		border-collapse: separate;
		border-spacing: 0 var(--musify-spacing-small);
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-label);
		line-height: var(--musify-line-height-heading-small);
	}
	.cover-column {
		width: 7.98005%;
	}
	.title-column {
		width: 16.591334%;
	}
	/* Narrow tables keep room for the first-column inset and the full-size cover. */
	@container managed-song-table (max-width: 1199px) {
		.cover-column {
			width: 80px;
		}
		.title-column {
			width: auto;
		}
	}
	.metadata-column {
		width: 12.99096%;
	}
	.actions-column {
		width: 10.473815%;
	}
	th,
	td {
		box-sizing: border-box;
		padding: 0 var(--musify-spacing-medium);
		text-align: right;
		vertical-align: middle;
	}
	th {
		height: var(--musify-managed-song-table-header-height);
		font-size: var(--musify-font-size-label);
		line-height: var(--musify-line-height-heading-small);
		font-weight: var(--musify-font-weight-medium);
	}
	td {
		height: var(--musify-managed-song-table-row-height);
		padding-top: var(--musify-spacing-small);
		padding-bottom: var(--musify-spacing-small);
	}
	th:first-child,
	td:first-child {
		padding-left: var(--musify-managed-song-table-first-column-padding-inline-start);
		text-align: left;
	}
	th:nth-child(2),
	td:nth-child(2) {
		text-align: left;
	}
	tbody tr[data-playback-available='true'],
	.compact-row[data-playback-available='true'] {
		cursor: pointer;
	}
	tbody tr[data-playback-available='false'],
	.compact-row[data-playback-available='false'] {
		cursor: not-allowed;
	}
	tbody td {
		background: var(--musify-color-bg-raised);
	}
	tbody tr:hover td,
	tbody tr:focus-within td,
	tr.editing td {
		background: var(--musify-color-bg-hover);
	}
	tbody td:first-child {
		border-radius: var(--musify-radius-medium) 0 0 var(--musify-radius-medium);
	}
	tbody td:last-child {
		border-radius: 0 var(--musify-radius-medium) var(--musify-radius-medium) 0;
	}
	.cover {
		display: block;
		width: var(--musify-managed-song-table-cover-size);
		height: var(--musify-managed-song-table-cover-size);
		overflow: hidden;
		border-radius: var(--musify-radius-small);
		background: var(--musify-color-bg-image-placeholder);
	}
	.song-title {
		display: block;
		overflow: hidden;
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-small);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-large);
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.tags {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: flex-end;
		gap: var(--musify-spacing-extra-small);
		min-width: 0;
	}
	.author {
		box-sizing: border-box;
		max-width: 100%;
		padding: var(--musify-managed-song-table-author-padding-block) var(--musify-spacing-small);
		overflow: hidden;
		border-radius: var(--musify-radius-fully-rounded);
		background: var(--musify-color-bg-on-raised);
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.plain-metadata {
		display: block;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	time {
		white-space: nowrap;
	}
	.icon-action.delete-action {
		color: var(--musify-color-status-error);
	}
	.round-action {
		display: inline-grid;
		flex-shrink: 0;
		place-items: center;
		width: var(--musify-managed-song-table-action-button-size);
		height: var(--musify-managed-song-table-action-button-size);
		padding: 0;
		border-radius: var(--musify-radius-fully-rounded);
	}
	.save-action {
		background: transparent;
		color: var(--musify-color-accent-primary);
	}
	.cancel-action {
		background: transparent;
		color: var(--musify-color-icon-secondary);
	}
	.actions {
		display: flex;
		justify-content: center;
		align-items: center;
		gap: var(--musify-spacing-extra-small);
		opacity: 0;
	}
	tr:hover .actions,
	tr:focus-within .actions,
	tr.editing .actions {
		opacity: 1;
	}
	button {
		border: 0;
		font: inherit;
		cursor: pointer;
	}
	.icon-action {
		display: inline-flex;
		flex-shrink: 0;
		justify-content: center;
		align-items: center;
		width: var(--musify-managed-song-table-action-button-size);
		height: var(--musify-managed-song-table-action-button-size);
		padding: 0;
		border-radius: var(--musify-radius-fully-rounded);
		background: transparent;
		color: var(--musify-color-icon-secondary);
	}
	.icon-action:not(:disabled):hover,
	.round-action:not(:disabled):hover,
	.save:not(:disabled):hover,
	.cancel:not(:disabled):hover {
		background: var(--musify-color-bg-on-raised);
	}
	.round-action:disabled,
	.save:disabled,
	.cancel:disabled {
		opacity: 0.5;
	}
	.managed-song-table :global(svg.add-genre-icon) {
		width: var(--musify-managed-song-table-small-icon-size);
		height: var(--musify-managed-song-table-small-icon-size);
	}
	/* The author and genre "+" controls share one square box so their margins match. */
	.icon-action.add-action {
		width: var(--musify-managed-song-table-add-button-size);
		height: var(--musify-managed-song-table-add-button-size);
	}
	.managed-song-table :global(.dropdown.icon-trigger) {
		--musify-dropdown-icon-trigger-size: var(--musify-managed-song-table-add-button-size);
	}
	:global(svg.row-action-icon) {
		width: var(--musify-managed-song-table-action-icon-size);
		height: var(--musify-managed-song-table-action-icon-size);
	}
	button:disabled {
		cursor: default;
	}
	.title-input {
		box-sizing: border-box;
		width: 100%;
		height: var(--musify-managed-song-table-title-input-height);
		padding: 0 var(--musify-spacing-small);
		border: 0;
		border-radius: var(--musify-radius-small);
		background: var(--musify-color-bg-on-raised);
		color: var(--musify-color-text-primary);
		font: inherit;
		font-size: var(--musify-font-size-small);
	}
	.save,
	.cancel {
		height: var(--musify-managed-song-table-action-height);
		padding: 0 var(--musify-spacing-extra-small);
		border-radius: var(--musify-radius-fully-rounded);
		font-size: var(--musify-font-size-label);
	}
	.save {
		background: transparent;
		color: var(--musify-color-accent-primary);
	}
	.cancel {
		background: transparent;
		color: var(--musify-color-text-secondary);
	}
	button:focus-visible,
	input:focus-visible {
		outline: var(--musify-focus-ring-width) solid var(--musify-color-accent-primary);
		outline-offset: var(--musify-focus-ring-offset);
	}
	.compact-list,
	.compact-header {
		display: none;
	}

	@container managed-song-table (max-width: 679px) {
		.table-scroll {
			display: none;
		}
		.compact-header {
			box-sizing: border-box;
			display: grid;
			grid-template-columns:
				minmax(0, 3fr) minmax(0, 2fr)
				var(--musify-managed-song-table-compact-status-badge-width)
				var(--musify-managed-song-table-compact-duration-width)
				var(--musify-managed-song-table-compact-actions-width);
			align-items: center;
			gap: var(--musify-spacing-small);
			height: var(--musify-managed-song-table-header-height);
			padding-inline: calc(var(--musify-spacing-small) * 2);
			color: var(--musify-color-text-secondary);
			font-size: var(--musify-font-size-label);
			font-weight: var(--musify-font-weight-medium);
			line-height: var(--musify-line-height-heading-small);
		}
		.compact-header-title {
			padding-left: calc(var(--musify-managed-song-table-cover-size) + var(--musify-spacing-small));
		}
		.compact-header-status {
			/* Align with the plain status badge text, which sits after its inline padding. */
			padding-left: var(--musify-spacing-medium);
		}
		.compact-header-duration {
			text-align: right;
		}
		.compact-list {
			display: flex;
			flex-direction: column;
			gap: var(--musify-spacing-extra-small);
			padding-block: var(--musify-spacing-small) 0;
			padding-inline: var(--musify-spacing-small);
		}
		.compact-row {
			box-sizing: border-box;
			display: grid;
			gap: var(--musify-spacing-extra-small);
			min-width: 0;
			padding: var(--musify-spacing-small);
			border-radius: var(--musify-radius-medium);
			color: var(--musify-color-text-secondary);
			font-size: var(--musify-font-size-label);
			line-height: var(--musify-line-height-heading-small);
		}
		.compact-row:hover,
		.compact-row:focus-within,
		.compact-row.editing {
			background: var(--musify-color-bg-hover);
		}
		.compact-primary-line {
			display: grid;
			grid-template-columns:
				minmax(0, 3fr) minmax(0, 2fr)
				var(--musify-managed-song-table-compact-status-badge-width)
				var(--musify-managed-song-table-compact-duration-width)
				minmax(var(--musify-managed-song-table-compact-actions-width), max-content);
			align-items: center;
			gap: var(--musify-spacing-small);
			min-width: 0;
		}
		.compact-song {
			display: flex;
			align-items: center;
			gap: var(--musify-spacing-small);
			width: 100%;
			min-width: 0;
		}
		.compact-song-text {
			display: grid;
			flex: 1;
			gap: var(--musify-spacing-minimal);
			min-width: 0;
		}
		.compact-song .song-title,
		.compact-artist {
			display: block;
			max-width: 100%;
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}
		.compact-genres {
			align-content: center;
			max-width: 100%;
			overflow: hidden;
		}
		.compact-genres {
			--musify-genre-pill-box-sizing: border-box;
			--musify-genre-pill-max-width: 100%;
			--musify-genre-pill-overflow: hidden;
			--musify-genre-pill-text-overflow: ellipsis;
		}
		.compact-artist {
			color: var(--musify-color-text-secondary);
			font-size: var(--musify-font-size-label);
			line-height: var(--musify-line-height-heading-small);
		}
		.compact-edit-song {
			display: flex;
			align-items: center;
			gap: var(--musify-spacing-small);
			min-width: 0;
		}
		.compact-edit-song .title-input {
			width: 100%;
		}
		.compact-edit-song .compact-song-text {
			gap: var(--musify-managed-song-table-compact-edit-gap);
		}
		.compact-duration {
			text-align: right;
			white-space: nowrap;
		}
		.compact-actions {
			display: flex;
			justify-content: flex-end;
			align-items: center;
			gap: var(--musify-spacing-extra-small);
			opacity: 0;
		}
		.compact-row:hover .compact-actions,
		.compact-row:focus-within .compact-actions,
		.compact-row.editing .compact-actions {
			opacity: 1;
		}
		.compact-meta-line {
			display: flex;
			flex-wrap: wrap;
			justify-content: space-between;
			align-items: center;
			gap: var(--musify-spacing-extra-small) var(--musify-spacing-medium);
			min-width: 0;
			padding-left: var(--musify-managed-song-table-compact-meta-indent);
		}
		/* An empty date line would still add a grid gap and push the row content off center. */
		.compact-meta-line:has(time:empty) {
			display: none;
		}
		.compact-meta-line time {
			margin-left: auto;
			color: var(--musify-color-text-secondary);
			font-size: var(--musify-font-size-label);
			white-space: nowrap;
		}
		.compact-tags {
			justify-content: flex-start;
		}
	}
	.save:disabled {
		background: var(--musify-color-bg-raised);
		color: var(--musify-color-text-secondary);
		opacity: 0.5;
		cursor: not-allowed;
	}
</style>
