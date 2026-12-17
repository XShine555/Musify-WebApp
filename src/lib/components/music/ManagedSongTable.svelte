<script lang="ts">
	import Icon from '@iconify/svelte';
	import deleteIcon from '@iconify-icons/material-symbols/delete-outline-rounded';
	import editIcon from '@iconify-icons/material-symbols/edit-outline-rounded';

	import { isPlaceholder } from '#lib/data/placeholders';
	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import StatusBadge from '#lib/components/catalog/StatusBadge.svelte';
	import TrackMenuButton from '#lib/components/catalog/TrackMenuButton.svelte';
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

	const NO_COAUTHORS_LABEL = '-';

	function describeCoauthors(track: ManagedTrack) {
		return track.coauthors.length > 0
			? track.coauthors.map(({ name }) => name).join(', ')
			: NO_COAUTHORS_LABEL;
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
</script>

{#snippet artwork(track: ManagedTrack)}
	<span class="cover" data-bone="shape"
		><CoverImage src={coverSrcAtSize(track.coverSrc, 'small')} /></span
	>
{/snippet}
{#snippet rowActions(track: ManagedTrack)}
	<button
		class="icon-action"
		data-bone="shape"
		type="button"
		aria-label={`Edit ${track.title}`}
		onclick={() => onEdit(track)}><Icon class="row-action-icon" icon={editIcon} /></button
	>
	<button
		class="icon-action delete-action"
		data-bone="shape"
		type="button"
		aria-label={`Delete ${track.title}`}
		disabled
		title="Song deletion interaction is not designed yet"
		><Icon class="row-action-icon" icon={deleteIcon} /></button
	>
{/snippet}
<div class="managed-song-table musify-song-data-table-scroll">
	<table class="musify-data-table musify-song-data-table" aria-label="Your uploaded songs">
		<colgroup>
			<col />
			<col />
			<col />
			<col />
			<col />
			<col />
			<col />
		</colgroup>
		<thead>
			<tr
				><th scope="col">Song</th><th scope="col">Coauthors</th><th scope="col">Genres</th><th
					scope="col">Status</th
				><th scope="col">Added</th><th scope="col">Duration</th><th scope="col"
					><span class="musify-visually-hidden">Actions</span></th
				></tr
			>
		</thead>
		<tbody>
			{#each tracks as track (track.id)}
				<tr
					class:musify-skeleton={isPlaceholder(track.id)}
					inert={isPlaceholder(track.id)}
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
						<span class="song">
							{@render artwork(track)}
							<span class="song-title" data-bone="text" title={track.title}>{track.title}</span>
						</span>
					</td>
					<td class="coauthors">
						<span class="plain-metadata" data-bone="text" title={describeCoauthors(track)}
							>{describeCoauthors(track)}</span
						>
					</td>
					<td class="genres">
						<span class="plain-metadata" data-bone="text"
							>{track.genres.map(genreDisplayName).join(', ')}</span
						>
					</td>
					<td
						><span data-bone="text"
							><StatusBadge
								label={describeProcessingStatus(track.audioStatus)}
								tone={STATUS_TONES[track.audioStatus]}
								variant="plain"
							/></span
						></td
					>
					<td
						><time data-bone="text" datetime={track.createdAt}
							>{formatAddedDate(track.createdAt)}</time
						></td
					>
					<td><span data-bone="text">{formatTrackDuration(track.durationSeconds)}</span></td>
					<td>
						<div class="actions">
							<TrackMenuButton title={track.title} />
							{@render rowActions(track)}
						</div>
					</td>
				</tr>
			{/each}
		</tbody>
	</table>
</div>

<style>
	.managed-song-table {
		--musify-managed-song-table-action-icon-size: 16px;
		--musify-managed-song-table-action-button-size: 32px;
	}
	th,
	td {
		text-align: right;
	}
	th:first-child,
	td:first-child {
		text-align: left;
	}
	th:last-child,
	td:last-child {
		text-align: center;
	}
	tbody tr[data-playback-available='true'] {
		cursor: pointer;
	}
	tbody tr[data-playback-available='false'] {
		cursor: not-allowed;
	}
	.song {
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-small);
		min-width: 0;
	}
	.cover {
		display: block;
		flex: 0 0 var(--musify-data-table-cover-size);
		width: var(--musify-data-table-cover-size);
		height: var(--musify-data-table-cover-size);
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
	.plain-metadata {
		display: block;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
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
	tr:is(:focus-visible, :has(:focus-visible)) .actions {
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
</style>
