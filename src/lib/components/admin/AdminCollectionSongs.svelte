<script lang="ts">
	import Icon from '@iconify/svelte';
	import closeIcon from '@iconify-icons/material-symbols/close-rounded';

	import Dropdown from '#lib/components/ui/Dropdown.svelte';
	import EmptyCover from '#lib/components/ui/EmptyCover.svelte';
	import { formatTrackDuration } from '#lib/data/tracks';
	import type { AdminCollectionSong } from '#lib/types/admin';

	type Props = {
		songs: readonly AdminCollectionSong[];
		addableSongs: readonly AdminCollectionSong[];
		collectionLabel: 'playlist' | 'album';
		onAdd: (songId: string) => void;
		onRemove: (songId: string) => void;
	};

	let { songs, addableSongs, collectionLabel, onAdd, onRemove }: Props = $props();
	const headingId = $props.id();
	const addOptions = $derived([
		{ value: '', label: 'Add a song…', disabled: true },
		...addableSongs.map((song) => ({ value: song.id, label: `${song.title}, ${song.artist}` }))
	]);
</script>

<section class="songs" aria-labelledby={headingId}>
	<span id={headingId} class="label">Songs, {songs.length}</span>

	{#if songs.length === 0}
		<p class="empty" role="status">This {collectionLabel} has no songs.</p>
	{:else}
		<ul>
			{#each songs as song (song.id)}
				<li>
					<span class="cover"><EmptyCover type="song" /></span>
					<span class="text">
						<span class="title" title={song.title}>{song.title}</span>
						<span class="artist" title={song.artist}>{song.artist}</span>
					</span>
					<span class="duration">{formatTrackDuration(song.durationSeconds)}</span>
					<button
						type="button"
						aria-label={`Remove ${song.title} from the ${collectionLabel}`}
						onclick={() => onRemove(song.id)}
					>
						<Icon icon={closeIcon} aria-hidden="true" />
					</button>
				</li>
			{/each}
		</ul>
	{/if}

	<div class="add">
		<Dropdown label="Add a song" options={addOptions} onSelect={onAdd} />
	</div>
</section>

<style>
	.songs {
		--musify-admin-playlist-song-row-height: 56px;
		--musify-admin-playlist-song-cover-size: 40px;
		--musify-admin-playlist-songs-visible-rows: 4;
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
		min-width: 0;
	}

	.add {
		--musify-control-background: var(--musify-color-bg-raised);
		margin-top: var(--musify-spacing-extra-small);
	}

	.label {
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-label);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-heading-small);
	}

	ul {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
		max-height: calc(
			var(--musify-admin-playlist-songs-visible-rows) *
				var(--musify-admin-playlist-song-row-height) +
				(var(--musify-admin-playlist-songs-visible-rows) - 1) * var(--musify-spacing-extra-small)
		);
		margin: 0;
		padding: 0;
		overflow-y: auto;
		list-style: none;
	}

	li {
		box-sizing: border-box;
		display: flex;
		flex: 0 0 var(--musify-admin-playlist-song-row-height);
		align-items: center;
		gap: var(--musify-spacing-small);
		height: var(--musify-admin-playlist-song-row-height);
		padding: 0 var(--musify-spacing-small);
		border-radius: var(--musify-radius-medium);
		background: var(--musify-color-bg-raised);
	}

	li:hover {
		background: var(--musify-color-bg-hover);
	}

	.cover {
		flex: 0 0 var(--musify-admin-playlist-song-cover-size);
		width: var(--musify-admin-playlist-song-cover-size);
		height: var(--musify-admin-playlist-song-cover-size);
		overflow: hidden;
		border-radius: var(--musify-radius-small);
		background: var(--musify-color-bg-image-placeholder);
	}

	.text {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
	}

	.title,
	.artist {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.title {
		color: var(--musify-color-text-primary);
		font-size: var(--musify-font-size-small);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-large);
	}

	.artist {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-extra-small);
		line-height: var(--musify-line-height-heading-small);
	}

	.duration {
		flex-shrink: 0;
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-label);
		line-height: var(--musify-line-height-heading-small);
	}

	button {
		display: inline-grid;
		flex: 0 0 32px;
		place-items: center;
		width: 32px;
		height: 32px;
		padding: 0;
		border: 0;
		border-radius: var(--musify-radius-fully-rounded);
		background: transparent;
		color: var(--musify-color-icon-secondary);
		cursor: pointer;
		opacity: 0;
	}

	/* The button keeps its space so the duration does not shift when it appears. */
	li:hover button,
	li:focus-within button {
		opacity: 1;
	}

	@media (hover: none) {
		button {
			opacity: 1;
		}
	}

	button:hover {
		background: var(--musify-color-bg-on-raised);
	}

	button :global(svg) {
		width: 16px;
		height: 16px;
	}

	button:focus-visible {
		outline: var(--musify-focus-ring-width) solid var(--musify-color-accent-primary);
		outline-offset: var(--musify-focus-ring-offset);
	}

	.empty {
		margin: 0;
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
	}
</style>
