<script lang="ts">
	import Icon from '@iconify/svelte';
	import MusicNoteIcon from '@iconify-svelte/material-symbols/music-note';
	import { favoriteIcon } from '#lib/icons/google-material';

	type Props = {
		type: 'song' | 'album' | 'playlist' | 'favorite';
	};

	let { type }: Props = $props();
	// Iconify Material Design Icons data: mdi:music-note, mdi:album, mdi:playlist-music.
	const icons = {
		album: {
			width: 24,
			height: 24,
			body: '<path fill="currentColor" d="M12 11a1 1 0 0 0-1 1a1 1 0 0 0 1 1a1 1 0 0 0 1-1a1 1 0 0 0-1-1m0 5.5c-2.5 0-4.5-2-4.5-4.5s2-4.5 4.5-4.5s4.5 2 4.5 4.5s-2 4.5-4.5 4.5M12 2A10 10 0 0 0 2 12a10 10 0 0 0 10 10a10 10 0 0 0 10-10A10 10 0 0 0 12 2"/>'
		},
		playlist: {
			width: 24,
			height: 24,
			body: '<path fill="currentColor" d="M15 6H3v2h12zm0 4H3v2h12zM3 16h8v-2H3zM17 6v8.18c-.31-.11-.65-.18-1-.18a3 3 0 0 0-3 3a3 3 0 0 0 3 3a3 3 0 0 0 3-3V8h3V6z"/>'
		},
		favorite: favoriteIcon
	};
</script>

<span class="empty-cover" aria-hidden="true">
	<span class="icon" class:favorite-icon={type === 'favorite'}>
		{#if type === 'song'}
			<MusicNoteIcon width="100%" height="100%" />
		{:else}
			<Icon icon={icons[type]} width="100%" height="100%" />
		{/if}
	</span>
</span>

<style>
	.empty-cover {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 100%;
		border-radius: 13px;
		background: var(--musify-color-bg-image-placeholder);
		overflow: hidden;
	}

	.icon {
		display: block;
		width: min(56px, 35%);
		aspect-ratio: 1;
		color: var(--musify-color-text-primary);
	}

	.icon.favorite-icon {
		width: min(56px, 35.7142857%);
		color: var(--musify-color-text-primary);
	}

	.icon :global(svg) {
		display: block;
	}
</style>
