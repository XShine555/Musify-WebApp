<script lang="ts">
	import Icon from '@iconify/svelte';
	import addIcon from '@iconify-icons/material-symbols/add';
	import closeIcon from '@iconify-icons/ant-design/close-outlined';

	import { isPlaceholder } from '#lib/data/placeholders';
	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import type { CatalogTrack } from '#lib/types/music';

	type Props = {
		tracks: readonly CatalogTrack[];
		action: 'Add' | 'Remove';
		disabled?: boolean;
		onSelect: (id: string) => void;
	};

	let { tracks, action, disabled = false, onSelect }: Props = $props();
</script>

<div
	class="song-table"
	role="list"
	aria-label={action === 'Add' ? 'Available songs' : 'Added songs'}
>
	{#each tracks as track (track.id)}
		<div
			role="listitem"
			class:musify-skeleton={isPlaceholder(track.id)}
			inert={isPlaceholder(track.id)}
		>
			<button
				type="button"
				{disabled}
				aria-label={`${action} ${track.title} ${action === 'Add' ? 'to' : 'from'} album`}
				onclick={() => onSelect(track.id)}
			>
				<span class="cover" data-bone="shape" aria-hidden="true"
					><CoverImage src={track.coverSrc} /></span
				>
				<span class="details">
					<span class="title" data-bone="text">{track.title}</span>
					<span class="artist" data-bone="text">{track.artist}</span>
				</span>
				<span class="row-action" data-bone="shape" aria-hidden="true">
					{#if action === 'Add'}
						<Icon icon={addIcon} />
					{:else}
						<Icon icon={closeIcon} />
					{/if}
				</span>
			</button>
		</div>
	{/each}
</div>

<style>
	.song-table {
		--musify-album-song-row-action-size: 28px;
		--musify-album-song-row-action-icon-size: 16px;
		--musify-album-song-details-gap: 3px;
		--musify-album-song-details-optical-offset: 1px;
		--musify-album-song-hover-duration: 120ms;
		flex: 0 0 auto;
		min-height: max-content;
		margin-right: calc(-1 * var(--musify-album-create-scrollbar-center-offset, 0px));
		padding-right: var(--musify-album-create-scrollbar-center-offset, 0px);
		overflow: visible;
		display: flex;
		flex-direction: column;
		gap: var(--musify-data-table-row-gap);
	}
	[role='listitem'] {
		position: relative;
		isolation: isolate;
		border-radius: var(--musify-radius-medium);
		background: var(--musify-color-bg-on-raised);
	}
	[role='listitem']::before {
		position: absolute;
		z-index: -1;
		inset: 0;
		border-radius: var(--musify-radius-medium);
		background: var(--musify-color-bg-hover);
		content: '';
		opacity: 0;
		pointer-events: none;
		transition: opacity var(--musify-album-song-hover-duration) ease;
	}
	button {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-small);
		width: 100%;
		height: var(--musify-data-table-row-height);
		padding: 0 var(--musify-data-table-cell-padding);
		border: 0;
		border-radius: var(--musify-radius-medium);
		background: transparent;
		color: var(--musify-color-text-primary);
		font: inherit;
		text-align: left;
	}
	.row-action {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		margin-left: auto;
		width: var(--musify-album-song-row-action-size);
		height: var(--musify-album-song-row-action-size);
		flex: 0 0 var(--musify-album-song-row-action-size);
		color: var(--musify-color-icon-secondary);
		opacity: 0;
	}
	[role='listitem']:hover .row-action,
	[role='listitem']:is(:focus-visible, :has(:focus-visible)) .row-action {
		opacity: 1;
	}
	[role='listitem']:hover::before,
	[role='listitem']:is(:focus-visible, :has(:focus-visible))::before {
		opacity: 1;
	}
	.cover {
		display: block;
		width: var(--musify-data-table-cover-size);
		height: var(--musify-data-table-cover-size);
		flex: 0 0 var(--musify-data-table-cover-size);
		border-radius: var(--musify-radius-small);
		background: var(--musify-color-bg-image-placeholder);
		overflow: hidden;
	}
	.details {
		display: flex;
		min-width: 0;
		flex-direction: column;
		gap: var(--musify-album-song-details-gap);
		transform: translateY(var(--musify-album-song-details-optical-offset));
	}
	.row-action :global(svg) {
		width: var(--musify-album-song-row-action-icon-size);
		height: var(--musify-album-song-row-action-icon-size);
	}
	.title {
		font-size: var(--musify-font-size-navigation);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-size21);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.artist {
		color: var(--musify-color-text-secondary);
		font-size: var(--musify-font-size-extra-small);
		line-height: var(--musify-line-height-heading-small);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
</style>
