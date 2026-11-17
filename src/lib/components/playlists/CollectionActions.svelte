<script lang="ts">
	import Icon from '@iconify/svelte';
	import moreIcon from '@iconify-icons/ant-design/more-outlined';
	import editIcon from '@iconify-icons/ant-design/edit-outlined';
	import deleteIcon from '@iconify-icons/ant-design/delete-outlined';
	import playIcon from '@iconify-icons/ant-design/caret-right-outlined';

	type Props = {
		canPlay: boolean;
		canEdit: boolean;
		canDelete: boolean;
		onPlay: () => void;
		onEdit: () => void;
		onDelete: () => void;
	};
	let { canPlay, canEdit, canDelete, onPlay, onEdit, onDelete }: Props = $props();
	let menu: HTMLDivElement;

	function invoke(action: () => void) {
		menu.hidePopover();
		action();
	}
</script>

<button class="more" type="button" aria-label="Playlist actions" popovertarget="playlist-actions"
	><Icon class="more-icon" icon={moreIcon} /></button
>
<div bind:this={menu} id="playlist-actions" popover class="menu" aria-label="Playlist actions">
	<button type="button" disabled={!canPlay} onclick={() => invoke(onPlay)}
		><Icon class="menu-icon" icon={playIcon} />Play playlist</button
	>
	<button type="button" disabled={!canEdit} onclick={() => invoke(onEdit)}
		><Icon class="menu-icon" icon={editIcon} />Edit playlist</button
	>
	<button type="button" disabled={!canDelete} onclick={() => invoke(onDelete)}
		><Icon class="menu-icon" icon={deleteIcon} />Delete playlist</button
	>
</div>

<style>
	.more {
		--musify-collection-actions-more-size: 32px;
		--musify-collection-actions-more-icon-size: 18px;

		display: grid;
		place-items: center;
		width: var(--musify-collection-actions-more-size);
		height: var(--musify-collection-actions-more-size);
		border: 0;
		background: transparent;
		color: var(--musify-color-icon-secondary);
		cursor: pointer;
		anchor-name: --playlist-actions;
	}
	.menu {
		--musify-collection-actions-menu-width: 228px;
		--musify-collection-actions-menu-padding: 6px;
		--musify-collection-actions-menu-row-height: 36px;
		--musify-collection-actions-menu-icon-size: 16px;

		position: fixed;
		position-anchor: --playlist-actions;
		top: anchor(bottom);
		left: auto;
		right: anchor(right);
		margin: var(--musify-spacing-extra-small) 0 0;
		width: var(--musify-collection-actions-menu-width);
		padding: var(--musify-collection-actions-menu-padding);
		border: 0;
		border-radius: var(--musify-radius-large);
		background: var(--musify-color-bg-dropdown);
		color: var(--musify-color-text-secondary);
	}
	.menu button {
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-small);
		width: 100%;
		height: var(--musify-collection-actions-menu-row-height);
		padding: 0 var(--musify-spacing-extra-small);
		border: 0;
		border-radius: var(--musify-radius-small);
		background: transparent;
		color: inherit;
		font: inherit;
		font-size: var(--musify-font-size-extra-small);
		font-weight: var(--musify-font-weight-regular);
		text-align: left;
		cursor: pointer;
	}
	.menu :global(.menu-icon) {
		display: block;
		flex: 0 0 var(--musify-collection-actions-menu-icon-size);
		width: var(--musify-collection-actions-menu-icon-size);
		height: var(--musify-collection-actions-menu-icon-size);
	}
	.more :global(.more-icon) {
		width: var(--musify-collection-actions-more-icon-size);
		height: var(--musify-collection-actions-more-icon-size);
	}
	.menu button:hover:not(:disabled),
	.menu button:focus-visible {
		background: var(--musify-color-bg-hover);
	}
	.menu button:disabled {
		opacity: 0.48;
		cursor: default;
	}
</style>
