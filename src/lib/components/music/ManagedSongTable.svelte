<script lang="ts">
	import Icon from '@iconify/svelte';
	import editIcon from '@iconify-icons/ant-design/edit-outlined';
	import deleteIcon from '@iconify-icons/ant-design/delete-outlined';
	import plusIcon from '@iconify-icons/ant-design/plus-outlined';

	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import GenrePill from '#lib/components/music/GenrePill.svelte';
	import StatusBadge from '#lib/components/music/StatusBadge.svelte';
	import TablePagination from '#lib/components/music/TablePagination.svelte';
	import { describeProcessingStatus } from '#lib/data/music';
	import type { ManagedTrack } from '#lib/types/music';

	type Props = {
		tracks: readonly ManagedTrack[];
		playbackUnavailable: boolean;
		editLayout: boolean;
		selectedTrackId: string | null;
		onEdit: (track: ManagedTrack) => void;
		onCloseEdit: () => void;
		onRemove: (track: ManagedTrack) => void;
		removingTrackId: string | null;
	};
	let {
		tracks,
		playbackUnavailable,
		selectedTrackId,
		onEdit,
		onCloseEdit,
		onRemove,
		removingTrackId
	}: Props = $props();
	let editedTitle = $state('');
	let pageNumber = $state(1);
	const currentPage = $derived(Math.min(pageNumber, Math.max(1, Math.ceil(tracks.length / 8))));
	const visibleTracks = $derived(tracks.slice((currentPage - 1) * 8, currentPage * 8));
	function openEditor(track: ManagedTrack) {
		editedTitle = track.title;
		onEdit(track);
	}

	function formatDuration(seconds: number) {
		return `${Math.floor(seconds / 60)}:${Math.floor(seconds % 60)
			.toString()
			.padStart(2, '0')}`;
	}
</script>

<div class="managed-song-table">
	<div class="table-scroll">
		<table aria-label="Your uploaded songs">
			<colgroup
				><col class="cover-column" /><col class="title-column" /><col class="authors-column" /><col
					class="genres-column"
				/><col class="status-column" /><col class="duration-column" /><col
					class="actions-column"
				/></colgroup
			>
			<thead
				><tr
					><th>Cover</th><th>Title</th><th><div class="column-content">Authors</div></th><th
						><div class="column-content">Genres</div></th
					><th><div class="column-content">Status</div></th><th
						class="center"><div class="column-content">Duration</div></th
					><th class="center">Actions</th></tr
				></thead
			>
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
						<td
							><span class="cover"
								>{#if track.coverSrc}<CoverImage src={track.coverSrc} />{/if}</span
							></td
						>
						<td
							>{#if editing}<input
									class="title-input"
									aria-label={`Title for ${track.title}`}
									maxlength="200"
									bind:value={editedTitle}
									onkeydown={(event) => {
										if (event.key === 'Escape') {
											onCloseEdit();
										}
									}}
								/>{:else}<span class="song-title">{track.title}</span>{/if}</td
						>
						<td
							><div class="column-content"><div class="tags">
								<span class="author">{track.artist}</span>{#if editing}<button
										class="icon-action"
										type="button"
										aria-label="Add author"
										disabled
										title="Author editing is not supported by the API"
										><Icon icon={plusIcon} width="14" height="14" /></button
									>{/if}
							</div></div></td
						>
						<td
							><div class="column-content"><div class="tags">
								{#each track.genres as genre (genre)}<GenrePill
										label={genre}
										toneOverride={['alternative', 'alternative rock', 'alternativo'].includes(
											genre.toLowerCase()
										)
											? 'blue'
											: undefined}
									/>{/each}{#if editing}<button
										class="icon-action"
										type="button"
										aria-label="Add genre"
										disabled
										title="Genre editing is not supported by the API"
										><Icon icon={plusIcon} width="14" height="14" /></button
									>{/if}
							</div></div></td
						>
						<td
							><div class="column-content"><StatusBadge
								label={describeProcessingStatus(track.audioStatus)}
								tone={track.audioStatus === 'Completed'
									? 'ready'
									: track.audioStatus === 'Failed'
										? 'error'
										: track.audioStatus === 'Processing'
											? 'processing'
											: 'pending'}
							/></div></td
						>
						<td class="center"><div class="column-content">{formatDuration(track.durationSeconds)}</div></td>
						<td class="center"
							><div class="actions">
								{#if editing}<button
										class="save"
										type="button"
										disabled
										title="Saving existing songs is not supported by the API">Save</button
									><button class="cancel" type="button" onclick={onCloseEdit}>Cancel</button
									>{:else}<button
										class="icon-action song-action"
										type="button"
										aria-label={`Delete ${track.title}`}
										disabled={playbackUnavailable || removingTrackId !== null}
										onclick={() => onRemove(track)}
										><Icon icon={deleteIcon} width="16" height="16" /></button
									><button
										class="icon-action song-action"
										type="button"
										aria-label={`Edit ${track.title}`}
										onclick={() => openEditor(track)}
										><Icon icon={editIcon} width="16" height="16" /></button
									>{/if}
							</div></td
						>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
	<TablePagination total={tracks.length} bind:page={pageNumber} />
</div>

<style>
	.managed-song-table {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-height: 0;
		min-width: 0;
	}
	.table-scroll {
		flex: 1;
		min-height: 0;
		overflow: auto;
	}
	table {
		width: 100%;
		min-width: 960px;
		table-layout: fixed;
		border-collapse: collapse;
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-label);
		line-height: var(--musify-line-height-heading-small);
	}
	.cover-column {
		width: 128px;
	}
	.title-column {
		width: calc((100% - 128px) * 34 / 91);
	}
	.authors-column {
		width: calc((100% - 128px) * 11.375 / 91);
	}
	.genres-column {
		width: calc((100% - 128px) * 11.375 / 91);
	}
	.status-column {
		width: calc((100% - 128px) * 11.375 / 91);
	}
	.duration-column {
		width: calc((100% - 128px) * 11.375 / 91);
	}
	.actions-column {
		width: calc((100% - 128px) * 11.5 / 91);
	}
	th,
	td {
		box-sizing: border-box;
		padding: 0 12px 0 0;
		text-align: left;
	}
	th:nth-child(n + 3):nth-child(-n + 6),
	td:nth-child(n + 3):nth-child(-n + 6) {
		padding-right: 12px;
		text-align: left;
	}
	.column-content {
		width: 100%;
		max-width: 100%;
		margin-left: 0;
		text-align: left;
	}
	th {
		height: 40px;
		background: var(--musify-color-bg-raised);
		font-size: var(--musify-font-size-extra-small);
		line-height: var(--musify-line-height-medium);
		font-weight: 400;
	}
	td {
		height: 72px;
		border-bottom: 1px solid var(--musify-color-border-subtle);
	}
	th:first-child,
	td:first-child {
		padding-left: 64px;
		padding-right: 0;
	}
	.center {
		text-align: center;
		padding-right: 0;
	}
	tbody tr:hover,
	tbody tr:focus-within,
	tr.editing {
		background: var(--musify-color-bg-elevated);
	}
	.cover {
		display: block;
		width: 48px;
		height: 48px;
		border-radius: var(--musify-radius-small);
		overflow: hidden;
		background: var(--musify-color-bg-image-placeholder);
	}
	.song-title {
		display: block;
		overflow: hidden;
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
		font-weight: 500;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.title-input {
		box-sizing: border-box;
		width: calc(100% - 16px);
		height: 36px;
		border: 0;
		border-radius: var(--musify-radius-small);
		padding: 0 12px;
		background: var(--musify-color-bg-raised);
		color: var(--musify-color-text-primary);
		font: inherit;
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
	}
	.tags {
		display: flex;
		align-items: center;
		justify-content: flex-start;
		gap: 8px;
		min-width: 0;
		overflow-x: auto;
	}
	.author {
		max-width: 100%;
		overflow: hidden;
		padding: 6px 12px;
		border-radius: var(--musify-radius-fully-rounded);
		background: var(--musify-color-bg-raised);
		color: var(--musify-color-text-secondary);
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: var(--musify-font-size-label);
	}
	.actions {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
	}
	button {
		border: 0;
		cursor: pointer;
		font: inherit;
		color: inherit;
	}
	.icon-action {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 28px;
		height: 28px;
		padding: 0;
		background: transparent;
		color: var(--musify-color-icon-secondary);
	}
	.song-action {
		width: 32px;
		height: 32px;
	}
	.save,
	.cancel {
		height: 28px;
		padding: 0 8px;
		font-size: var(--musify-font-size-label);
	}
	.save {
		border-radius: var(--musify-radius-fully-rounded);
		background: var(--musify-color-accent-primary);
		color: var(--musify-color-text-on-accent);
	}
	.cancel {
		border-radius: 10px;
		background: var(--musify-color-bg-raised);
		color: var(--musify-color-text-primary);
	}
	button:disabled {
		cursor: default;
	}
	button:focus-visible,
	input:focus-visible {
		outline: 2px solid var(--musify-color-accent-primary);
		outline-offset: 2px;
	}
</style>
