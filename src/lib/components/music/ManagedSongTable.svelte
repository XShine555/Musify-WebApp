<script lang="ts">
	import { invalidate } from '$app/navigation';
	import { saveTrackDraft } from '#lib/music/save';
	import { isGenre, type GenreOption } from '#lib/data/upload';
	import Icon from '@iconify/svelte';
	import editIcon from '@iconify-icons/material-symbols/edit-outline-rounded';
	import deleteIcon from '@iconify-icons/material-symbols/delete-outline-rounded';
	import addIcon from '@iconify-icons/material-symbols/add-rounded';

	import Dropdown from '#lib/components/ui/Dropdown.svelte';
	import { genreDisplayName } from '#lib/data/genre-display';
	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import GenrePill from '#lib/components/music/GenrePill.svelte';
	import StatusBadge from '#lib/components/music/StatusBadge.svelte';
	import { coverSrcAtSize } from '#lib/data/artwork';
	import { describeProcessingStatus } from '#lib/data/music';
	import { formatTrackDuration } from '#lib/data/tracks';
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
		</label>{:else}<span class="cover"><CoverImage src={coverSrcAtSize(track.coverSrc, 'small')} /></span>{/if}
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
		{#snippet trigger()}<Icon icon={addIcon} width="14" height="14" aria-hidden="true" />{/snippet}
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
					<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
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
						<td class="authors"
							><div class="tags">
								<span class="author">{track.artist}</span>{#if editing}<button
										class="icon-action"
										type="button"
										aria-label="Add author"
										disabled
										title="Author editing is not supported by the API"
										><Icon icon={addIcon} width="14" height="14" /></button
									>{/if}
							</div></td
						>
						<td class="genres"
							><div class="tags">
								{#each editing ? editedGenres : track.genres as genre (genre)}<GenrePill
										label={genre}
										variant="neutral-rounded"
										onRemove={editing
											? () => {
													editedGenres = editedGenres.filter((item) => item !== genre);
												}
											: undefined}
									/>{/each}{#if editing}{@render genrePicker()}{/if}
							</div></td
						>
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
										><Icon icon={editIcon} width="16" height="16" /></button
									>
									<button
										class="icon-action"
										type="button"
										aria-label={`Delete ${track.title}`}
										disabled
										title="Song deletion interaction is not designed yet"
										><Icon icon={deleteIcon} width="16" height="16" /></button
									>
								{/if}
							</div>
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
	<div class="compact-list" role="list" aria-label="Your uploaded songs">
		{#each tracks as track (track.id)}
			{@const editing = selectedTrackId === track.id}
			<!-- svelte-ignore a11y_no_noninteractive_tabindex a11y_no_noninteractive_element_interactions -->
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
										class="icon-action"
										type="button"
										aria-label="Add author"
										disabled
										title="Author editing is not supported by the API"
										><Icon icon={addIcon} width="14" height="14" /></button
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
								><Icon icon={editIcon} width="16" height="16" /></button
							>
							<button
								class="icon-action"
								type="button"
								aria-label={`Delete ${track.title}`}
								disabled
								title="Song deletion interaction is not designed yet"
								><Icon icon={deleteIcon} width="16" height="16" /></button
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
		--musify-genre-pill-neutral-background: var(--musify-color-bg-on-raised);
		box-sizing: border-box;
		min-width: 0;
		width: 100%;
		container: managed-song-table / inline-size;
	}
	.table-scroll {
		padding-inline: var(--musify-spacing-small);
		overflow: visible;
	}
	table {
		width: 100%;
		min-width: 0;
		table-layout: fixed;
		border-collapse: separate;
		border-spacing: 0 var(--musify-spacing-extra-small);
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
	.metadata-column {
		width: 12.99096%;
	}
	.actions-column {
		width: 10.473815%;
	}
	th,
	td {
		box-sizing: border-box;
		padding: 0;
		text-align: right;
		vertical-align: middle;
	}
	th {
		height: 40px;
		font-size: var(--musify-font-size-label);
		line-height: var(--musify-line-height-heading-small);
		font-weight: 500;
	}
	td {
		height: 72px;
		padding-top: 12px;
		padding-bottom: 12px;
	}
	th:first-child,
	td:first-child {
		padding-left: 20px;
		text-align: left;
	}
	th:nth-child(2),
	td:nth-child(2) {
		text-align: left;
	}
	th:nth-child(3),
	td:nth-child(3) {
		padding-right: var(--musify-spacing-medium);
	}
	td.genres {
		padding-left: var(--musify-spacing-medium);
	}
	tbody tr[data-playback-available='true'],
	.compact-row[data-playback-available='true'] {
		cursor: pointer;
	}
	tbody tr[data-playback-available='false'],
	.compact-row[data-playback-available='false'] {
		cursor: not-allowed;
	}
	tbody tr:hover td,
	tbody tr:focus-within td,
	tr.editing td {
		background: var(--musify-color-bg-on-raised);
	}
	tbody td:first-child {
		border-radius: var(--musify-radius-medium) 0 0 var(--musify-radius-medium);
	}
	tbody td:last-child {
		border-radius: 0 var(--musify-radius-medium) var(--musify-radius-medium) 0;
	}
	.cover {
		display: block;
		width: 48px;
		height: 48px;
		overflow: hidden;
		border-radius: var(--musify-radius-small);
		background: var(--musify-color-bg-image-placeholder);
	}
	tr:hover .cover,
	tr:focus-within .cover,
	tr.editing .cover,
	.compact-row:hover .cover,
	.compact-row:focus-within .cover,
	.compact-row.editing .cover {
		--musify-color-bg-image-placeholder: var(--musify-color-bg-row-hover-content);
	}
	.song-title {
		display: block;
		overflow: hidden;
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-small);
		font-weight: 500;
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
	.tags:hover :global(.genre-pill[data-variant='neutral-rounded']) {
		background: var(--musify-color-bg-row-hover-content);
	}
	.author {
		box-sizing: border-box;
		max-width: 100%;
		padding: 6px var(--musify-spacing-small);
		overflow: hidden;
		border-radius: var(--musify-radius-fully-rounded);
		background: var(--musify-color-bg-on-raised);
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	tr:hover .author,
	tr:focus-within .author,
	tr.editing .author,
	.compact-row:hover .author,
	.compact-row:focus-within .author,
	.compact-row.editing .author {
		background: var(--musify-color-bg-row-hover-content);
	}
	tr:hover,
	tr:focus-within,
	tr.editing,
	.compact-row:hover,
	.compact-row:focus-within,
	.compact-row.editing {
		--musify-genre-pill-neutral-background: var(--musify-color-bg-row-hover-content);
	}
	tr:hover .title-input,
	tr:focus-within .title-input,
	tr.editing .title-input,
	.compact-row:hover .title-input,
	.compact-row:focus-within .title-input,
	.compact-row.editing .title-input {
		background: var(--musify-color-bg-row-hover-content);
	}
	time {
		white-space: nowrap;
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
		width: 32px;
		height: 32px;
		padding: 0;
		background: transparent;
		color: var(--musify-color-icon-secondary);
	}
	button:disabled {
		cursor: default;
	}
	.title-input {
		box-sizing: border-box;
		width: calc(100% - 28px);
		height: 36px;
		padding: 0 var(--musify-spacing-small);
		border: 0;
		border-radius: var(--musify-radius-small);
		background: var(--musify-color-bg-raised);
		color: var(--musify-color-text-primary);
		font: inherit;
		font-size: var(--musify-font-size-small);
	}
	.save,
	.cancel {
		height: 28px;
		padding: 0 var(--musify-spacing-extra-small);
		border-radius: var(--musify-radius-fully-rounded);
		font-size: var(--musify-font-size-label);
	}
	.save {
		background: var(--musify-color-accent-primary);
		color: var(--musify-color-text-on-accent);
	}
	.cancel {
		background: var(--musify-color-bg-raised);
		color: var(--musify-color-text-primary);
	}
	button:focus-visible,
	input:focus-visible {
		outline: 2px solid var(--musify-color-accent-primary);
		outline-offset: 2px;
	}
	.compact-list {
		display: none;
	}

	@container managed-song-table (max-width: 1099px) {
		.table-scroll {
			display: none;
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
			background: var(--musify-color-bg-on-raised);
		}
		.compact-primary-line {
			display: grid;
			grid-template-columns: minmax(0, 2fr) minmax(0, 1fr) 120px 40px 112px;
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
		.compact-genres :global(.genre-pill) {
			box-sizing: border-box;
			max-width: 100%;
			overflow: hidden;
			text-overflow: ellipsis;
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
			gap: calc(var(--musify-spacing-minimal) + 2px);
		}
		.compact-duration {
			white-space: nowrap;
		}
		.compact-actions {
			display: flex;
			justify-content: flex-end;
			align-items: center;
			gap: var(--musify-spacing-extra-small);
			opacity: 1;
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
			padding-left: 60px;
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
