<script lang="ts">
	import Icon from '@iconify/svelte';
	import addIcon from '@iconify-icons/material-symbols/add';
	import closeIcon from '@iconify-icons/ant-design/close-outlined';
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
		<div role="listitem">
			<button
				type="button"
				{disabled}
				aria-label={`${action} ${track.title} ${action === 'Add' ? 'to' : 'from'} album`}
				onclick={() => onSelect(track.id)}
			>
				<span class="cover" aria-hidden="true"><CoverImage src={track.coverSrc} /></span>
				<span class="details">
					<span class="title">{track.title}</span>
					<span class="artist">{track.artist}</span>
				</span>
				<span class="row-action" aria-hidden="true">
					{#if action === 'Add'}
						<Icon icon={addIcon} width="16" height="16" />
					{:else}
						<Icon icon={closeIcon} width="16" height="16" />
					{/if}
				</span>
			</button>
		</div>
	{/each}
</div>

<style>
	.song-table {
		flex: 0 1 auto;
		min-height: 0;
		max-height: 544px;
		margin-right: calc(-1 * var(--album-scrollbar-center-offset));
		padding-right: var(--album-scrollbar-center-offset);
		overflow: auto;
	}
	[role='listitem'] {
		position: relative;
		isolation: isolate;
	}
	[role='listitem']::before {
		position: absolute;
		z-index: -1;
		inset: 0;
		border-radius: var(--musify-radius-small);
		background: var(--musify-color-bg-hover);
		content: '';
		opacity: 0;
		pointer-events: none;
		transition: opacity 120ms ease;
	}
	button {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-compact);
		width: 100%;
		height: var(--musify-table-row-height);
		padding: 0 var(--musify-spacing-medium);
		border: 0;
		border-radius: var(--musify-radius-small);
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
		width: 28px;
		height: 28px;
		flex: 0 0 28px;
		color: var(--musify-color-icon-secondary);
		opacity: 0;
	}
	[role='listitem']:hover .row-action,
	[role='listitem']:focus-within .row-action {
		opacity: 1;
	}
	[role='listitem']:hover::before,
	[role='listitem']:focus-within::before {
		opacity: 1;
	}
	.cover {
		display: block;
		width: 42px;
		height: 42px;
		flex: 0 0 42px;
		border-radius: var(--musify-radius-small);
		background: var(--musify-color-bg-image-placeholder);
		overflow: hidden;
	}
	.details {
		display: flex;
		min-width: 0;
		flex-direction: column;
		gap: 3px;
		transform: translateY(1px);
	}
	.title {
		font-size: var(--musify-font-size-navigation);
		font-weight: 500;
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
