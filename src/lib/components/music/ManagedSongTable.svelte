<script lang="ts">
	import EditIcon from '@iconify-svelte/material-symbols/edit-outline-rounded';
	import DeleteIcon from '@iconify-svelte/material-symbols/delete-outline-rounded';
	import AddIcon from '@iconify-svelte/material-symbols/add-rounded';

	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import GenrePill from '#lib/components/music/GenrePill.svelte';
	import StatusBadge from '#lib/components/music/StatusBadge.svelte';
	import TablePagination from '#lib/components/music/TablePagination.svelte';
	import { describeProcessingStatus } from '#lib/data/music';
	import type { ManagedTrack } from '#lib/types/music';

	type Props = {
		tracks: readonly ManagedTrack[];
		playbackUnavailable: boolean;
		selectedTrackId: string | null;
		onEdit: (track: ManagedTrack) => void;
		onCloseEdit: () => void;
	};

	let { tracks, playbackUnavailable, selectedTrackId, onEdit, onCloseEdit }: Props = $props();
	let editedTitle = $state('');
	let pageNumber = $state(1);

	const PAGE_SIZE = 8;
	const STATUS_TONES = {
		Completed: 'ready',
		Pending: 'pending',
		Processing: 'processing',
		Failed: 'error'
	} as const;
	const currentPage = $derived(
		Math.min(pageNumber, Math.max(1, Math.ceil(tracks.length / PAGE_SIZE)))
	);
	const visibleTracks = $derived(
		tracks.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
	);
	const dateFormatter = new Intl.DateTimeFormat('en-US', {
		month: 'short',
		day: 'numeric',
		year: 'numeric',
		timeZone: 'UTC'
	});

	function openEditor(track: ManagedTrack) {
		editedTitle = track.title;
		onEdit(track);
	}

	function formatDuration(seconds: number) {
		return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
	}

	function formatAddedDate(createdAt: string | undefined) {
		if (!createdAt || !Number.isFinite(Date.parse(createdAt))) {
			return '';
		}

		return dateFormatter.format(new Date(createdAt));
	}
</script>

<div class="managed-song-table">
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
						scope="col"><span class="visually-hidden">Actions</span></th
					></tr
				>
			</thead>
			<tbody>
				{#each visibleTracks as track (track.id)}
					{@const editing = selectedTrackId === track.id}
					<tr
						class:editing
						data-context-menu-kind="track"
						data-track-id={track.id}
						data-track-title={track.title}
						data-track-artist={track.artist}
						data-track-duration={track.durationSeconds}
						data-track-cover={track.coverSrc ?? ''}
						data-playback-available={!playbackUnavailable && track.audioStatus === 'Completed'}
					>
						<td><span class="cover"><CoverImage src={track.coverSrc} /></span></td>
						<td>
							{#if editing}
								<input
									class="title-input"
									aria-label={`Title for ${track.title}`}
									maxlength="200"
									bind:value={editedTitle}
									onkeydown={(event) => {
										if (event.key === 'Escape') {
											onCloseEdit();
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
										><AddIcon width="14" height="14" /></button
									>{/if}
							</div></td
						>
						<td class="genres"
							><div class="tags">
								{#each track.genres as genre (genre)}<GenrePill
										label={genre}
										variant="neutral-rounded"
									/>{/each}{#if editing}<button
										class="icon-action"
										type="button"
										aria-label="Add genre"
										disabled
										title="Genre editing is not supported by the API"
										><AddIcon width="14" height="14" /></button
									>{/if}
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
						<td>{formatDuration(track.durationSeconds)}</td>
						<td>
							<div class="actions">
								{#if editing}
									<button
										class="save"
										type="button"
										disabled
										title="Saving existing songs is not supported by the API">Save</button
									>
									<button class="cancel" type="button" onclick={onCloseEdit}>Cancel</button>
								{:else}
									<button
										class="icon-action"
										type="button"
										aria-label={`Edit ${track.title}`}
										onclick={() => openEditor(track)}><EditIcon width="16" height="16" /></button
									>
									<button
										class="icon-action"
										type="button"
										aria-label={`Delete ${track.title}`}
										disabled
										title="Song deletion interaction is not designed yet"
										><DeleteIcon width="16" height="16" /></button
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
		{#each visibleTracks as track (track.id)}
			{@const editing = selectedTrackId === track.id}
			<article
				class="compact-row"
				class:editing
				role="listitem"
				data-context-menu-kind="track"
				data-track-id={track.id}
				data-track-title={track.title}
				data-track-artist={track.artist}
				data-track-duration={track.durationSeconds}
				data-track-cover={track.coverSrc ?? ''}
				data-playback-available={!playbackUnavailable && track.audioStatus === 'Completed'}
			>
				<div class="compact-primary-line">
					{#if editing}
						<div class="compact-edit-song">
							<span class="cover"><CoverImage src={track.coverSrc} /></span>
							<div class="compact-song-text">
								<input
									class="title-input"
									aria-label={`Title for ${track.title}`}
									maxlength="200"
									bind:value={editedTitle}
									onkeydown={(event) => {
										if (event.key === 'Escape') {
											onCloseEdit();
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
										><AddIcon width="14" height="14" /></button
									>
								</div>
							</div>
						</div>
					{:else}
						<button
							class="compact-song"
							type="button"
							aria-label={`Edit ${track.title} and its metadata`}
							onclick={() => openEditor(track)}
						>
							<span class="cover"><CoverImage src={track.coverSrc} /></span>
							<span class="compact-song-text">
								<span class="song-title" title={track.title}>{track.title}</span>
								<span class="compact-artist" title={track.artist}>{track.artist}</span>
							</span>
						</button>
					{/if}

					<div class="tags compact-tags compact-genres">
						{#each track.genres as genre (genre)}
							<GenrePill label={genre} variant="neutral-rounded" />
						{/each}
						{#if editing}<button
								class="icon-action"
								type="button"
								aria-label="Add genre"
								disabled
								title="Genre editing is not supported by the API"
								><AddIcon width="14" height="14" /></button
							>{/if}
					</div>

					<StatusBadge
						label={describeProcessingStatus(track.audioStatus)}
						tone={STATUS_TONES[track.audioStatus]}
						variant="plain"
					/>
					<span class="compact-duration">{formatDuration(track.durationSeconds)}</span>
					<div class="compact-actions">
						{#if editing}
							<button
								class="save"
								type="button"
								disabled
								title="Saving existing songs is not supported by the API">Save</button
							>
							<button class="cancel" type="button" onclick={onCloseEdit}>Cancel</button>
						{:else}
							<button
								class="icon-action"
								type="button"
								aria-label={`Edit ${track.title}`}
								onclick={() => openEditor(track)}><EditIcon width="16" height="16" /></button
							>
							<button
								class="icon-action"
								type="button"
								aria-label={`Delete ${track.title}`}
								disabled
								title="Song deletion interaction is not designed yet"
								><DeleteIcon width="16" height="16" /></button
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
	{#if tracks.length > PAGE_SIZE}<TablePagination
			total={tracks.length}
			pageSize={PAGE_SIZE}
			bind:page={pageNumber}
		/>{/if}
</div>

<style>
	.managed-song-table {
		min-width: 0;
		width: 100%;
		container: managed-song-table / inline-size;
	}
	.table-scroll {
		margin-inline: var(--musify-spacing-medium);
		overflow-x: auto;
	}
	table {
		width: 100%;
		min-width: calc(1100px - var(--musify-spacing-medium) - var(--musify-spacing-medium));
		table-layout: fixed;
		border-collapse: separate;
		border-spacing: 0;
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
		padding-left: 32px;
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
	tbody tr:hover td,
	tbody tr:focus-within td,
	tr.editing td {
		background: var(--musify-color-bg-raised);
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
	.author {
		box-sizing: border-box;
		max-width: 100%;
		padding: 6px var(--musify-spacing-small);
		overflow: hidden;
		border-radius: var(--musify-radius-fully-rounded);
		background: var(--musify-color-bg-raised);
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	tr:hover .author,
	tr:hover :global(.genre-pill[data-variant='neutral-rounded']),
	tr.editing .author,
	tr.editing :global(.genre-pill[data-variant='neutral-rounded']) {
		background: var(--musify-color-bg-elevated);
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
		background: var(--musify-color-bg-elevated);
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
		background: var(--musify-color-bg-surface);
		color: var(--musify-color-text-primary);
	}
	button:focus-visible,
	input:focus-visible {
		outline: 2px solid var(--musify-color-accent-primary);
		outline-offset: 2px;
	}
	.visually-hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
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
			padding: var(--musify-spacing-small) var(--musify-spacing-medium) 0;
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
			background: var(--musify-color-bg-raised);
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
			padding: 0;
			background: transparent;
			color: inherit;
			text-align: left;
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
		.compact-row:hover :global(.genre-pill[data-variant='neutral-rounded']),
		.compact-row.editing :global(.genre-pill[data-variant='neutral-rounded']) {
			background: var(--musify-color-bg-elevated);
		}
		.compact-row.editing .compact-song-text .author {
			background: var(--musify-color-bg-elevated);
		}
	}
</style>
