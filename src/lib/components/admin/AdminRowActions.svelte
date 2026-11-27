<script lang="ts">
	import Icon from '@iconify/svelte';
	import deleteIcon from '@iconify-icons/material-symbols/delete-outline-rounded';
	import editIcon from '@iconify-icons/material-symbols/edit-outline-rounded';

	type Props = {
		name: string;
		onEdit: () => void;
		/** `null` keeps deletion inactive, such as for an illustrative item. */
		onDelete: (() => void) | null;
	};

	let { name, onEdit, onDelete }: Props = $props();
</script>

<div class="actions">
	<button type="button" aria-label={`Edit ${name}`} onclick={onEdit}>
		<Icon icon={editIcon} aria-hidden="true" />
	</button>
	<button
		class="delete"
		type="button"
		aria-label={`Delete ${name}`}
		disabled={!onDelete}
		title={onDelete ? undefined : 'Illustrative items cannot be deleted.'}
		onclick={() => onDelete?.()}
	>
		<Icon icon={deleteIcon} aria-hidden="true" />
	</button>
</div>

<style>
	.actions {
		display: flex;
		align-items: center;
		gap: var(--musify-spacing-extra-small);
	}

	button {
		--musify-admin-row-action-size: 32px;
		display: inline-grid;
		flex-shrink: 0;
		place-items: center;
		width: var(--musify-admin-row-action-size);
		height: var(--musify-admin-row-action-size);
		padding: 0;
		border: 0;
		border-radius: var(--musify-radius-fully-rounded);
		background: transparent;
		color: var(--musify-color-icon-secondary);
		cursor: pointer;
	}

	button :global(svg) {
		width: 16px;
		height: 16px;
	}

	button:not(:disabled):hover {
		background: var(--musify-color-bg-on-raised);
	}

	button.delete {
		color: var(--musify-color-status-error);
	}

	button:disabled {
		cursor: not-allowed;
	}

	button:focus-visible {
		outline: var(--musify-focus-ring-width) solid var(--musify-color-accent-primary);
		outline-offset: var(--musify-focus-ring-offset);
	}
</style>
