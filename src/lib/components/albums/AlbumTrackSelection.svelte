<script lang="ts">
	import Icon from '@iconify/svelte';
	import searchIcon from '@iconify-icons/ant-design/search-outlined';

	import type { CatalogTrack } from '#lib/types/music';

	type Props = {
		tracks: readonly CatalogTrack[];
		selectedIds: readonly string[];
		query?: string;
		disabled: boolean;
		onSelectionChange: (ids: string[]) => void;
	};

	let { tracks, selectedIds, query = $bindable(''), disabled, onSelectionChange }: Props = $props();
	const visibleTracks = $derived(
		tracks.filter((track) =>
			`${track.title} ${track.artist}`.toLowerCase().includes(query.toLowerCase())
		)
	);
</script>

<div class="mobile-select">
	<p>Step 2 of 2 · {selectedIds.length} {selectedIds.length === 1 ? 'song' : 'songs'} selected</p>
	<label class="mobile-search">
		<Icon icon={searchIcon} />
		<input bind:value={query} placeholder="Search songs…" aria-label="Search songs" />
	</label>
	<div class="mobile-track-list">
		{#each visibleTracks as track (track.id)}
			<label class="mobile-track">
				<span class="mobile-track-cover"></span>
				<span class="mobile-track-details">
					<span class="mobile-track-title">{track.title}</span>
					<span class="mobile-track-artist">{track.artist}</span>
				</span>
				<input
					type="checkbox"
					checked={selectedIds.includes(track.id)}
					{disabled}
					onchange={(event) => {
						const nextIds = event.currentTarget.checked
							? [...selectedIds, track.id]
							: selectedIds.filter((id) => id !== track.id);
						onSelectionChange(nextIds);
					}}
				/>
			</label>
		{/each}
	</div>
</div>

<style>
	.mobile-select {
		--musify-album-selection-top-padding: var(--musify-spacing-medium);
		display: flex;
		flex: 0 0 auto;
		flex-direction: column;
		gap: var(--musify-spacing-large);
		min-height: max-content;
		overflow: visible;
		padding-top: var(--musify-album-selection-top-padding);
	}
	.mobile-select p {
		margin: 0;
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
	}
	.mobile-search {
		--musify-album-selection-search-height: 48px;
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-small);
		flex: 0 0 var(--musify-album-selection-search-height);
		background: var(--musify-color-bg-surface);
		color: var(--musify-color-icon-secondary);
	}
	.mobile-search :global(svg) {
		width: var(--musify-icon-size-search-table);
		height: var(--musify-icon-size-search-table);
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
		--musify-album-selection-row-min-height: 72px;
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-small);
		min-height: var(--musify-album-selection-row-min-height);
		padding: var(--musify-spacing-small) var(--musify-spacing-medium) var(--musify-spacing-small)
			var(--musify-spacing-small);
		border-radius: var(--musify-radius-medium);
		background: var(--musify-color-bg-surface);
	}
	.mobile-track-cover {
		--musify-album-selection-cover-size: 48px;
		flex: 0 0 var(--musify-album-selection-cover-size);
		height: var(--musify-album-selection-cover-size);
		overflow: hidden;
		border-radius: var(--musify-radius-small);
		background: var(--musify-color-bg-image-placeholder);
	}
	.mobile-track-details {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: var(--musify-spacing-minimal);
		min-width: 0;
	}
	.mobile-track-title,
	.mobile-track-artist {
		overflow: hidden;
		font-size: var(--musify-font-size-small);
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.mobile-track-artist {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-extra-small);
	}
	.mobile-track input {
		--musify-album-selection-checkbox-size: 20px;
		--musify-album-selection-checkbox-radius: 4px;
		appearance: none;
		position: relative;
		box-sizing: border-box;
		width: var(--musify-album-selection-checkbox-size);
		height: var(--musify-album-selection-checkbox-size);
		margin: 0 2px 0 0;
		border: 0;
		border-radius: var(--musify-album-selection-checkbox-radius);
		background: var(--musify-neutral-700);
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
		border: solid var(--musify-neutral-950);
		border-width: 0 2px 2px 0;
		content: '';
		transform: rotate(45deg);
	}
	.mobile-track input:focus-visible {
		outline: var(--musify-focus-ring-width) solid var(--musify-color-accent-primary);
		outline-offset: var(--musify-focus-ring-offset);
	}
</style>
