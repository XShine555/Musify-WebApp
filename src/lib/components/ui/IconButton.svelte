<script lang="ts">
	import Icon from '@iconify/svelte';
	import type { IconifyIcon } from '@iconify/svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';

	type Props = Omit<HTMLButtonAttributes, 'children' | 'aria-label'> & {
		label: string;
		icon: IconifyIcon;
		tone?: 'secondary' | 'accent' | 'danger';
		presentation?: 'default' | 'player-transport' | 'player-target';
		hideAtCompact?: boolean;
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
		presentation = 'default',
		hideAtCompact = false,
		variant = 'inline',
		type = 'button',
		...attributes
	}: Props = $props();
</script>

<button
	{...attributes}
	{type}
	aria-label={label}
	data-variant={variant}
	data-tone={tone}
	data-presentation={presentation}
	data-hide-at-compact={hideAtCompact ? 'true' : undefined}
>
	<Icon {icon} aria-hidden="true" />
</button>

<style>
	button {
		box-sizing: border-box;
		display: inline-flex;
		flex-shrink: 0;
		align-items: center;
		justify-content: center;
		width: var(--musify-icon-button-width, var(--musify-icon-button-size-inline));
		height: var(--musify-icon-button-height, var(--musify-icon-button-size-inline));
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--musify-color-icon-secondary);
	}

	button :global(svg) {
		width: var(--musify-icon-size, var(--musify-icon-size-default));
		height: var(--musify-icon-size, var(--musify-icon-size-default));
	}

	button[data-variant='notification'] {
		width: var(--musify-icon-button-width, var(--musify-icon-button-size-notification));
		height: var(--musify-icon-button-height, var(--musify-icon-button-size-notification));
	}

	button[data-variant='play'] {
		width: var(--musify-icon-button-width, var(--musify-icon-button-size-play));
		height: var(--musify-icon-button-height, var(--musify-icon-button-size-play));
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
		/* Keep the exported artwork's optical center within its circular controls. */
		padding: 9px var(--musify-spacing-extra-small) 7px;
		width: var(--musify-icon-button-width, var(--musify-icon-button-size-collection));
		height: var(--musify-icon-button-height, var(--musify-icon-button-size-collection));
		background: var(--musify-control-background, var(--musify-color-bg-surface));
	}
	button[data-variant='collection-play'] {
		width: var(--musify-icon-button-width, var(--musify-icon-button-size-collection-play));
		height: var(--musify-icon-button-height, var(--musify-icon-button-size-collection-play));
		padding: 13px var(--musify-spacing-small) 11px;
		background: var(--musify-color-accent-primary);
		color: var(--musify-color-text-on-accent);
	}
	button[data-tone='danger'] {
		color: var(--musify-color-status-error);
	}

	button[data-variant='playlist-play'],
	button[data-variant='playlist-shuffle'] {
		width: var(--musify-icon-button-width, var(--musify-icon-button-size-playlist));
		height: var(--musify-icon-button-height, var(--musify-icon-button-size-playlist));
		padding: var(--musify-spacing-extra-small);
		border-radius: var(--musify-radius-fully-rounded);
	}
	button[data-variant='playlist-play'] {
		background: var(--musify-color-accent-primary);
		color: var(--musify-color-text-on-accent);
	}

	button[data-variant='playlist-shuffle'] {
		background: var(--musify-color-bg-raised);
	}
	button[data-tone='accent']:not([data-variant='play']):not([data-variant='playlist-play']) {
		color: var(--musify-color-icon-accent);
	}
	button[aria-pressed='true']:not([data-variant='play']):not([data-variant='playlist-play']) {
		color: var(--musify-color-icon-accent);
	}

	button[data-presentation='player-transport'] {
		--musify-icon-button-width: var(--musify-icon-button-size-player-transport);
		--musify-icon-button-height: var(--musify-icon-button-size-player-transport);
		--musify-icon-size: var(--musify-icon-size-player-transport);
	}

	button[data-presentation='player-transport'][data-variant='play'] {
		--musify-icon-button-width: var(--musify-icon-button-size-player-play);
		--musify-icon-button-height: var(--musify-icon-button-size-player-play);
		--musify-icon-size: var(--musify-icon-size-player-play);
		color: var(--musify-color-text-on-accent);
	}

	button[data-presentation='player-transport'][data-variant='play'] :global(svg) {
		transform: none;
	}
	button[data-presentation='player-transport'][data-variant='play']::before {
		content: none;
	}
	button[data-presentation='player-target'] {
		--musify-icon-button-width: var(--musify-icon-button-size-inline);
		--musify-icon-button-height: var(--musify-icon-button-size-inline);
	}

	@container application (max-width: 600px) {
		button[data-presentation='player-transport'] {
			--musify-icon-button-width: var(--musify-icon-button-target-size-player-compact);
			--musify-icon-button-height: var(--musify-icon-button-target-size-player-compact);
		}

		button[data-hide-at-compact='true'] {
			display: none;
		}

		button[data-presentation='player-transport'][data-variant='play'] {
			--musify-icon-button-width: var(--musify-icon-button-target-size-player-compact);
			--musify-icon-button-height: var(--musify-icon-button-target-size-player-compact);
			position: relative;
			background: transparent;
		}
		button[data-presentation='player-transport'][data-variant='play']::before {
			position: absolute;
			inset: var(--musify-spacing-extra-extra-small);
			border-radius: var(--musify-radius-fully-rounded);
			background: var(--musify-color-accent-primary);
			content: '';
		}
		button[data-presentation='player-transport'][data-variant='play'] :global(svg) {
			position: relative;
		}
		button[data-presentation='player-target'] {
			--musify-icon-button-width: var(--musify-icon-button-target-size-player-compact);
			--musify-icon-button-height: var(--musify-icon-button-target-size-player-compact);
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		button {
			transition-duration: var(--musify-motion-duration-base);
		}
	}

	button:not(:disabled):hover {
		filter: brightness(1.25);
	}

	button:not(:disabled):active {
		filter: brightness(0.95);
		transform: scale(0.92);
	}

	/* The notification bell stays still: no press shrink and no eased hover. */
	button[data-variant='notification']:not(:disabled):active {
		transform: none;
	}

	button[data-variant='notification'] {
		transition: none;
	}
</style>
