<script lang="ts">
	import Icon, { type IconifyIcon } from '@iconify/svelte';

	type Props = {
		label: string;
		icon: IconifyIcon;
		tone?: 'default' | 'danger';
		disabled?: boolean;
		onclick: () => void;
	};

	let { label, icon, tone = 'default', disabled = false, onclick }: Props = $props();
</script>

<button data-bone="shape" data-tone={tone} type="button" aria-label={label} {disabled} {onclick}
	><Icon {icon} /></button
>

<style>
	button {
		--musify-collection-action-size: var(--musify-collection-controls-height);
		box-sizing: border-box;
		display: grid;
		place-items: center;
		flex: none;
		width: var(--musify-collection-action-size);
		height: var(--musify-collection-action-size);
		padding: 0;
		border: 0;
		border-radius: var(--musify-radius-fully-rounded);
		background: transparent;
		color: var(--musify-color-icon-secondary);
		cursor: pointer;
	}
	button[data-tone='danger'] {
		color: var(--musify-color-status-error);
	}
	button:hover:not(:disabled) {
		background: var(--musify-color-bg-raised);
	}
	button:disabled {
		cursor: not-allowed;
		opacity: 0.5;
	}
	button :global(svg) {
		width: var(--musify-icon-size-default);
		height: var(--musify-icon-size-default);
	}
	@container application (max-width: 1024px) {
		button {
			--musify-collection-action-size: var(--musify-field-height-compact);
		}
	}
</style>
