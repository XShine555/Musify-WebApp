<script lang="ts">
	import Icon from '@iconify/svelte';
	import closeIcon from '@iconify-icons/material-symbols/close-rounded';

	type Props = {
		label: string;
		isDisabled?: boolean;
		onRemove: () => void;
	};

	let { label, isDisabled = false, onRemove }: Props = $props();
</script>

<button type="button" aria-label={label} disabled={isDisabled} onclick={onRemove}>
	<Icon icon={closeIcon} aria-hidden="true" />
</button>

<style>
	button {
		--musify-chip-remove-size: 22px;
		--musify-chip-remove-icon-size: 14px;
		display: inline-grid;
		flex: 0 0 auto;
		place-items: center;
		width: var(--musify-chip-remove-size);
		height: var(--musify-chip-remove-size);
		padding: 0;
		border: 0;
		border-radius: var(--musify-radius-fully-rounded);
		background: transparent;
		color: inherit;
		cursor: pointer;
	}

	button:disabled {
		cursor: not-allowed;
		opacity: var(--musify-disabled-opacity);
	}

	button :global(svg) {
		width: var(--musify-chip-remove-icon-size);
		height: var(--musify-chip-remove-icon-size);
	}
</style>
