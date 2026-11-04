<script lang="ts">
	import Icon from '@iconify/svelte';
	import type { IconifyIcon } from '@iconify/svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';

	type IconComponent = new (...args: any[]) => any;

	type Props = Omit<HTMLButtonAttributes, 'children' | 'aria-label'> & {
		label: string;
		icon: IconifyIcon | IconComponent;
		tone?: 'secondary' | 'accent' | 'danger';
		variant?:
			| 'inline'
			| 'notification'
			| 'play'
			| 'playlist-play'
			| 'playlist-shuffle'
			| 'collection-play'
			| 'collection-action';
	};

	let {
		label,
		icon,
		tone = 'secondary',
		variant = 'inline',
		type = 'button',
		...attributes
	}: Props = $props();
</script>

<button {...attributes} {type} aria-label={label} data-variant={variant} data-tone={tone}>
	{#if typeof icon === 'function'}
		{@const MaterialIcon = icon}
		<MaterialIcon width="24" height="24" aria-hidden="true" />
	{:else}
		<Icon {icon} width="24" height="24" stroke-width="1.8" aria-hidden="true" />
	{/if}
</button>

<style>
	button {
		box-sizing: border-box;
		display: inline-flex;
		flex-shrink: 0;
		align-items: center;
		justify-content: center;
		width: 24px;
		height: 24px;
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--musify-color-icon-secondary);
	}

	button[data-variant='notification'] {
		width: 42px;
		height: 42px;
	}

	button[data-variant='play'] {
		width: 48px;
		height: 48px;
		border-radius: var(--musify-radius-fully-rounded);
		background: var(--musify-color-accent-primary);
		color: var(--musify-black);
	}
	button[data-variant='play'] :global(svg) {
		transform: scaleX(1.25);
	}
	button[data-variant='collection-play'],
	button[data-variant='collection-action'] {
		border-radius: var(--musify-radius-fully-rounded);
		padding: 9px var(--musify-spacing-extra-small) 7px;
		width: 40px;
		height: 40px;
		background: var(--musify-color-bg-surface);
	}
	button[data-variant='collection-play'] {
		width: 48px;
		height: 48px;
		padding: 13px var(--musify-spacing-small) 11px;
		background: var(--musify-color-accent-primary);
		color: var(--musify-color-text-on-accent);
	}
	button[data-tone='danger'] {
		color: var(--musify-color-status-error);
	}

	button[data-variant='playlist-play'],
	button[data-variant='playlist-shuffle'] {
		width: 40px;
		height: 40px;
		padding: var(--musify-spacing-extra-small);
		border-radius: var(--musify-radius-fully-rounded);
	}
	button[data-variant='playlist-play'] {
		background: var(--musify-color-accent-primary);
		color: var(--musify-color-text-on-accent);
	}

	button[data-variant='playlist-shuffle'] {
		background: var(--musify-color-bg-elevated);
	}
	button[data-tone='accent']:not([data-variant='play']):not([data-variant='playlist-play']) {
		color: var(--musify-color-icon-accent);
	}
	button[aria-pressed='true']:not([data-variant='play']):not([data-variant='playlist-play']) {
		color: var(--musify-color-icon-accent);
	}

	button :global(svg [stroke-width]) {
		stroke-width: 1.8px;
	}
</style>
