<script lang="ts">
	import { getContext } from 'svelte';
	import Icon from '@iconify/svelte';
	import deleteIcon from '@iconify-icons/material-symbols/delete-rounded';
	import editIcon from '@iconify-icons/material-symbols/edit-rounded';

	import { isPlaceholder } from '#lib/data/placeholders';
	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import StatusBadge from '#lib/components/catalog/StatusBadge.svelte';
	import { MUSIC_MENU_CONTEXT, type MusicMenu } from '#lib/collections/music-menu.svelte.ts';
	import { coverSrcAtSize } from '#lib/data/artwork';
	import { genreDisplayName } from '#lib/data/genre-display';
	import { describeProcessingStatus, isManagedTrackPlayable } from '#lib/data/music';
	import { formatAddedDate, formatTrackDuration } from '#lib/data/tracks';
	import type { ManagedTrack } from '#lib/types/music';

	type Props = {
		tracks: readonly ManagedTrack[];
		onPlay: (track: ManagedTrack) => void;
		onEdit: (track: ManagedTrack) => void;
		onDelete: (track: ManagedTrack) => void;
		/** Coauthors see the song in their list, but only its owner deletes it. */
		canDelete: (track: ManagedTrack) => boolean;
	};

	let { tracks, onPlay, onEdit, onDelete, canDelete }: Props = $props();

	const musicMenu = getContext<MusicMenu>(MUSIC_MENU_CONTEXT);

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

	function handleTrackClick(event: MouseEvent, track: ManagedTrack) {
		if (
			event.target instanceof Element &&
			event.target.closest('button, input, select, label, a')
		) {
			return;
		}

		if (isManagedTrackPlayable(track)) {
			onPlay(track);
		}
	}

	function handleTrackKeydown(event: KeyboardEvent, track: ManagedTrack) {
		if (event.target !== event.currentTarget || (event.key !== 'Enter' && event.key !== ' ')) {
			return;
		}

		event.preventDefault();

		if (isManagedTrackPlayable(track)) {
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
		disabled={!canDelete(track)}
		title={canDelete(track) ? undefined : 'Only the song owner can delete it.'}
		onclick={() => onDelete(track)}><Icon class="row-action-icon" icon={deleteIcon} /></button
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
					tabindex={isManagedTrackPlayable(track) ? 0 : undefined}
					aria-disabled={!isManagedTrackPlayable(track)}
					onclick={(event) => handleTrackClick(event, track)}
					onkeydown={(event) => handleTrackKeydown(event, track)}
					{@attach musicMenu.opens(() => ({
						kind: 'track',
						track: { ...track, playbackAvailable: isManagedTrackPlayable(track) }
					}))}
				>
					<td>
						<span class="song">
							{@render artwork(track)}
							<span class="song-title musify-truncate" data-bone="text" title={track.title}
								>{track.title}</span
							>
						</span>
					</td>
					<td class="coauthors">
						<span
							class="plain-metadata musify-truncate"
							data-bone="text"
							title={describeCoauthors(track)}>{describeCoauthors(track)}</span
						>
					</td>
					<td class="genres">
						<span class="plain-metadata musify-truncate" data-bone="text"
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
		--musify-managed-song-table-action-button-size: var(--musify-icon-action-size);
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
	tbody tr[aria-disabled='false'] {
		cursor: pointer;
	}
	tbody tr[aria-disabled='true'] {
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
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-small);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-large);
	}
	.plain-metadata {
		display: block;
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
