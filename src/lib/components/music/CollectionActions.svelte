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
	><Icon icon={moreIcon} width="18" height="18" /></button
>
<div bind:this={menu} id="playlist-actions" popover class="menu" aria-label="Playlist actions">
	<button type="button" disabled={!canPlay} onclick={() => invoke(onPlay)}
		><Icon icon={playIcon} width="16" height="16" />Play playlist</button
	>
	<button type="button" disabled={!canEdit} onclick={() => invoke(onEdit)}
		><Icon icon={editIcon} width="16" height="16" />Edit playlist</button
	>
	<button type="button" disabled={!canDelete} onclick={() => invoke(onDelete)}
		><Icon icon={deleteIcon} width="16" height="16" />Delete playlist</button
	>
</div>

<style>
	.more {
		display: grid;
		place-items: center;
		width: 32px;
		height: 32px;
		border: 0;
		background: transparent;
		color: var(--musify-color-icon-secondary);
		cursor: pointer;
		anchor-name: --playlist-actions;
	}
	.menu {
		position: fixed;
		position-anchor: --playlist-actions;
		top: anchor(bottom);
		left: auto;
		right: anchor(right);
		margin: 8px 0 0;
		width: 228px;
		padding: 6px;
		border: 0;
		border-radius: var(--musify-radius-large);
		background: var(--musify-color-bg-dropdown);
		color: var(--musify-color-text-secondary);
	}
	.menu button {
		display: flex;
		align-items: center;
		gap: 12px;
		width: 100%;
		height: 36px;
		padding: 0 8px;
		border: 0;
		border-radius: var(--musify-radius-small);
		background: transparent;
		color: inherit;
		font: inherit;
		font-size: var(--musify-font-size-extra-small);
		text-align: left;
		cursor: pointer;
	}
	.menu button :global(svg) {
		display: block;
		flex: 0 0 16px;
		width: 16px;
		height: 16px;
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
