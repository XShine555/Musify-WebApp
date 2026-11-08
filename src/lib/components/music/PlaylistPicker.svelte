<script lang="ts">
	import { menuTransition } from '#lib/utils/menu-transition.ts';
	import CoverImage from '#lib/components/ui/CoverImage.svelte';
	import type { Playlist } from '#lib/data/playlists';

	type AnchorPosition = { left: number; top: number };
	type Props = {
		playlists: readonly Playlist[];
		ariaLabel: string;
		anchorPosition: AnchorPosition;
		isIllustrative: boolean;
		pendingPlaylistId: string | null;
		pickerTop: number;
		placement: 'left' | 'right';
		pickerElement?: HTMLDivElement;
		onPointerEnter?: () => void;
		onPointerLeave?: () => void;
		onSelect: (playlistId: string) => void;
	};

	let {
		playlists,
		ariaLabel,
		anchorPosition,
		isIllustrative,
		pendingPlaylistId,
		pickerTop,
		placement,
		pickerElement = $bindable(),
		onPointerEnter = () => {},
		onPointerLeave = () => {},
		onSelect
	}: Props = $props();

	let pickerPosition = $state({ left: 0, top: 0 });

	function updatePickerPosition() {
		const element = pickerElement;
		const parentElement = element?.parentElement;
		const pickerBounds = element?.getBoundingClientRect();
		if (!element || !parentElement || !pickerBounds) {
			return;
		}

		const parentBounds = parentElement.getBoundingClientRect();
		const pickerStyles = getComputedStyle(element);
		const menuGap = Number.parseFloat(pickerStyles.getPropertyValue('--musify-context-menu-gap'));
		const viewportGutter = Number.parseFloat(
			pickerStyles.getPropertyValue('--musify-menu-viewport-gutter')
		);
		const desiredLeft =
			placement === 'right'
				? anchorPosition.left + parentBounds.width + menuGap
				: anchorPosition.left - menuGap - pickerBounds.width;
		const maximumLeft = window.innerWidth - viewportGutter - pickerBounds.width;
		const desiredTop = anchorPosition.top + pickerTop;
		const maximumTop = window.innerHeight - viewportGutter - pickerBounds.height;

		pickerPosition = {
			left: Math.max(viewportGutter, Math.min(desiredLeft, maximumLeft)),
			top: Math.max(viewportGutter, Math.min(desiredTop, maximumTop))
		};
	}

	$effect(() => {
		const element = pickerElement;
		const parentElement = element?.parentElement;

		if (!element || !parentElement) {
			return;
		}

		updatePickerPosition();
		window.addEventListener('resize', updatePickerPosition);

		return () => {
			window.removeEventListener('resize', updatePickerPosition);
		};
	});
</script>

<div
	class="picker"
	in:menuTransition|global={{ offsetY: 0 }}
	out:menuTransition|global={{ offsetY: 0 }}
	role="menu"
	tabindex="-1"
	aria-label={ariaLabel}
	style:left="{pickerPosition.left}px"
	style:top="{pickerPosition.top}px"
	bind:this={pickerElement}
	onpointerenter={onPointerEnter}
	onpointerleave={onPointerLeave}
>
	{#each playlists as playlist (playlist.id)}
		<button
			class="playlist-row"
			role="menuitem"
			tabindex="-1"
			type="button"
			disabled={isIllustrative || pendingPlaylistId !== null}
			aria-busy={pendingPlaylistId === playlist.id}
			onclick={() => onSelect(playlist.id)}
		>
			<span class="artwork" aria-hidden="true">
				<CoverImage src={playlist.coverSrc} type="playlist" />
			</span>
			<span class="name">{playlist.name}</span>
		</button>
	{/each}
</div>

<style>
	.picker {
		box-sizing: border-box;
		position: fixed;
		z-index: 1;
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
		width: 240px;
		max-width: calc(
			100vw - var(--musify-menu-viewport-gutter) - var(--musify-menu-viewport-gutter)
		);
		height: auto;
		max-height: min(
			202px,
			calc(100vh - var(--musify-menu-viewport-gutter) - var(--musify-menu-viewport-gutter))
		);
		padding: var(--musify-spacing-extra-small);
		overflow-y: auto;
		font-family: var(--musify-font-family-dm-sans), sans-serif;
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
		border: 1px solid var(--musify-color-border-subtle);
		border-radius: var(--musify-radius-medium);
		background: var(--musify-color-bg-dropdown);
		box-shadow: 0 8px 17px rgb(0 0 0 / 18%);
	}
	.playlist-row {
		box-sizing: border-box;
		display: flex;
		flex: 0 0 40px;
		align-items: center;
		gap: var(--musify-spacing-small);
		width: 100%;
		padding: 0 var(--musify-spacing-small);
		border: 0;
		border-radius: var(--musify-radius-small);
		background: transparent;
		color: var(--musify-color-text-primary);
		font: inherit;
		font-weight: 400;
		text-align: left;
		cursor: pointer;
	}
	.playlist-row:hover:not(:disabled),
	.playlist-row:focus-visible:not(:disabled) {
		background: var(--musify-color-bg-raised);
		outline: none;
	}
	.playlist-row:disabled {
		cursor: not-allowed;
		opacity: 0.4;
	}
	.artwork {
		display: block;
		flex: 0 0 32px;
		width: 32px;
		height: 32px;
		overflow: hidden;
		border-radius: 4px;
		background: var(--musify-color-bg-image-placeholder);
	}
	.name {
		min-width: 0;
		overflow: hidden;
		font-weight: 400;
		letter-spacing: var(--musify-letter-spacing-normal);
		text-overflow: ellipsis;
		white-space: nowrap;
	}
</style>
