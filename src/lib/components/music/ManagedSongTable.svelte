<script lang="ts">
	import Icon from '@iconify/svelte';
	import deleteIcon from '@iconify-icons/material-symbols/delete-outline-rounded';
	import editIcon from '@iconify-icons/material-symbols/edit-outline-rounded';

	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import GenrePill from '#lib/components/catalog/GenrePill.svelte';
	import StatusBadge from '#lib/components/catalog/StatusBadge.svelte';

	import { coverSrcAtSize } from '#lib/data/artwork';
	import { genreDisplayName } from '#lib/data/genre-display';
	import { describeProcessingStatus } from '#lib/data/music';
	import { formatAddedDate, formatTrackDuration } from '#lib/data/tracks';

	import type { ManagedTrack } from '#lib/types/music';

	type Props = {
		tracks: readonly ManagedTrack[];
		playbackUnavailable: boolean;
		onPlay: (track: ManagedTrack) => void;
		onEdit: (track: ManagedTrack) => void;
	};

	let { tracks, playbackUnavailable, onPlay, onEdit }: Props = $props();

	const STATUS_TONES = {
		Completed: 'ready',
		Pending: 'pending',
		Processing: 'processing',
		Failed: 'error'
	} as const;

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
</script>

{#snippet artwork(track: ManagedTrack)}
	<span class="cover"><CoverImage src={coverSrcAtSize(track.coverSrc, 'small')} /></span>
{/snippet}
{#snippet rowActions(track: ManagedTrack)}
	<button
		class="icon-action"
		type="button"
		aria-label={`Edit ${track.title}`}
		onclick={() => onEdit(track)}><Icon class="row-action-icon" icon={editIcon} /></button
	>
	<button
		class="icon-action delete-action"
		type="button"
		aria-label={`Delete ${track.title}`}
		disabled
		title="Song deletion interaction is not designed yet"
		><Icon class="row-action-icon" icon={deleteIcon} /></button
	>
{/snippet}
<svelte:window onpointerup={handleCompactPointerUp} onkeydown={handleCompactKeydown} />

<div class="managed-song-table">
	<div class="table-scroll">
		<table aria-label="Your uploaded songs">
			<colgroup>
				<col class="song-column" />
				<col class="metadata-column" />
				<col class="metadata-column" />
				<col class="metadata-column" />
				<col class="metadata-column" />
				<col class="metadata-column" />
				<col class="actions-column" />
			</colgroup>
			<thead>
				<tr
					><th scope="col">Song</th><th scope="col">Authors</th><th scope="col">Genres</th><th
						scope="col">Status</th
					><th scope="col">Added</th><th scope="col">Duration</th><th scope="col"
						><span class="musify-visually-hidden">Actions</span></th
					></tr
				>
			</thead>
			<tbody>
				{#each tracks as track (track.id)}
					<tr
						tabindex={canPlay(track) ? 0 : undefined}
						aria-disabled={!canPlay(track)}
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
						<td>
							<span class="song-cell">
								{@render artwork(track)}
								<span class="song-title" title={track.title}>{track.title}</span>
							</span>
						</td>
						<td class="authors">
							<span class="plain-metadata" title={track.artist}>{track.artist}</span>
						</td>
						<td class="genres">
							<span class="plain-metadata">{track.genres.map(genreDisplayName).join(', ')}</span>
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
							<div class="actions">{@render rowActions(track)}</div>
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
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<article
				class="compact-row"
				tabindex={canPlay(track) ? 0 : undefined}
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
					<div class="compact-song">
						{@render artwork(track)}
						<span class="compact-song-text">
							<span class="song-title" title={track.title}>{track.title}</span>
							<span class="compact-artist" title={track.artist}>{track.artist}</span>
						</span>
					</div>

					<div class="tags compact-tags compact-genres">
						{#each track.genres as genre (genre)}
							<GenrePill label={genre} variant="neutral-rounded" />
						{/each}
					</div>

					<StatusBadge
						label={describeProcessingStatus(track.audioStatus)}
						tone={STATUS_TONES[track.audioStatus]}
						variant="plain"
					/>
					<span class="compact-duration">{formatTrackDuration(track.durationSeconds)}</span>
					<div class="compact-actions">{@render rowActions(track)}</div>
				</div>

				<div class="compact-meta-line">
					<time datetime={track.createdAt}>{formatAddedDate(track.createdAt)}</time>
				</div>
			</article>
		{/each}
	</div>
</div>

<style>
	.managed-song-table {
		--musify-managed-song-table-header-height: 40px;
		--musify-managed-song-table-row-height: 72px;
		--musify-managed-song-table-cover-size: 48px;
		--musify-managed-song-table-action-icon-size: 16px;
		--musify-managed-song-table-action-button-size: 32px;
		--musify-managed-song-table-first-column-padding-inline-start: var(--musify-spacing-medium);
		--musify-managed-song-table-compact-duration-width: 40px;
		--musify-managed-song-table-compact-status-badge-width: 104px;
		--musify-managed-song-table-compact-actions-width: 72px;
		--musify-managed-song-table-compact-meta-indent: 60px;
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
	/* The song column holds the cover and the title, like the administration song table. */
	.song-column {
		width: 24.571384%;
	}
	@container managed-song-table (max-width: 1199px) {
		.song-column {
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
	tbody tr:focus-within td {
		background: var(--musify-color-bg-hover);
	}
	tbody td:first-child {
		border-radius: var(--musify-radius-medium) 0 0 var(--musify-radius-medium);
	}
	tbody td:last-child {
		border-radius: 0 var(--musify-radius-medium) var(--musify-radius-medium) 0;
	}
	.song-cell {
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-small);
		min-width: 0;
	}
	.cover {
		display: block;
		flex: 0 0 var(--musify-managed-song-table-cover-size);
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
	.actions {
		display: flex;
		justify-content: center;
		align-items: center;
		gap: var(--musify-spacing-extra-small);
		opacity: 0;
	}
	tr:hover .actions,
	tr:focus-within .actions {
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
	.icon-action:not(:disabled):hover {
		background: var(--musify-color-bg-on-raised);
	}
	:global(svg.row-action-icon) {
		width: var(--musify-managed-song-table-action-icon-size);
		height: var(--musify-managed-song-table-action-icon-size);
	}
	button:disabled {
		cursor: default;
	}
	button:focus-visible {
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
		.compact-row:focus-within {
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
		.compact-row:focus-within .compact-actions {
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
</style>
