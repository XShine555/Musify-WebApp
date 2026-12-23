<script lang="ts">
	import {
		computeSubmenuPosition,
		MENU_VIEWPORT_GUTTER_PX
	} from '#lib/utils/context-menu-position';
	import { menuTransition } from '#lib/utils/menu-transition';
	import { createPhoneViewport } from '#lib/utils/phone-viewport.svelte.ts';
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
		onPointerEnter = () => {},
		onPointerLeave = () => {},
		onSelect
	}: Props = $props();

	const viewport = createPhoneViewport();
	let pickerElement = $state<HTMLDivElement>();
	let pickerPosition = $state({ left: 0, top: 0 });

	function updatePickerPosition() {
		const element = pickerElement;
		const parentElement = element?.parentElement;
		const pickerBounds = element?.getBoundingClientRect();
		if (!element || !parentElement || !pickerBounds) {
			return;
		}

		const parentBounds = parentElement.getBoundingClientRect();

		pickerPosition = computeSubmenuPosition({
			viewport: { width: window.innerWidth, height: window.innerHeight },
			anchor: anchorPosition,
			menuWidth: parentBounds.width,
			submenu: pickerBounds,
			side: placement,
			offsetTop: pickerTop
		});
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
	class:sheet={viewport.isPhone}
	in:menuTransition|global={{ offsetY: 0, sheet: viewport.isPhone }}
	out:menuTransition|global={{ offsetY: 0, sheet: viewport.isPhone }}
	role="menu"
	tabindex="-1"
	aria-label={ariaLabel}
	style:left={viewport.isPhone ? undefined : `${pickerPosition.left}px`}
	style:top={viewport.isPhone ? undefined : `${pickerPosition.top}px`}
	style:--musify-menu-viewport-gutter="{MENU_VIEWPORT_GUTTER_PX}px"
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
			<span class="name musify-truncate">{playlist.name}</span>
		</button>
	{/each}
</div>

<style>
	.picker {
		--musify-playlist-picker-width: 240px;
		--musify-playlist-picker-max-height: 202px;
		--musify-playlist-picker-row-height: 40px;

		box-sizing: border-box;
		position: fixed;
		z-index: 1;
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-extra-small);
		width: var(--musify-playlist-picker-width);
		max-width: calc(
			100vw - var(--musify-menu-viewport-gutter) - var(--musify-menu-viewport-gutter)
		);
		height: auto;
		max-height: min(
			var(--musify-playlist-picker-max-height),
			calc(100vh - var(--musify-menu-viewport-gutter) - var(--musify-menu-viewport-gutter))
		);
		padding: var(--musify-spacing-extra-small);
		overflow-y: auto;
		font-size: var(--musify-font-size-small);
		line-height: var(--musify-line-height-large);
		border: 0;
		border-radius: var(--musify-radius-medium);
		background: var(--musify-color-bg-dropdown);
		box-shadow: none;
	}
	.picker.sheet {
		--musify-playlist-picker-row-height: 56px;

		inset: auto 0 0;
		z-index: 2;
		width: 100%;
		max-width: none;
		max-height: 72dvh;
		padding: var(--musify-spacing-medium) var(--musify-spacing-small)
			calc(var(--musify-spacing-medium) + env(safe-area-inset-bottom));
		border-radius: 20px 20px 0 0;
		font-size: var(--musify-font-size-medium);
		overscroll-behavior: contain;
	}
	.playlist-row {
		box-sizing: border-box;
		display: flex;
		flex: 0 0 var(--musify-playlist-picker-row-height);
		align-items: center;
		width: 100%;
		padding: 0 var(--musify-spacing-small);
		border: 0;
		border-radius: var(--musify-radius-small);
		background: transparent;
		color: var(--musify-color-text-primary);
		font: inherit;
		font-weight: var(--musify-font-weight-regular);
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
		opacity: var(--musify-disabled-opacity-low);
	}
	.name {
		min-width: 0;
		font-weight: var(--musify-font-weight-regular);
		letter-spacing: var(--musify-letter-spacing-normal);
	}
</style>
