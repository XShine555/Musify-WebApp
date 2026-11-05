<script lang="ts">
	import Icon from '@iconify/svelte';
	import musicNoteIcon from '@iconify-icons/material-symbols/music-note';
	import albumIcon from '@iconify-icons/material-symbols/album';
	import queueMusicIcon from '@iconify-icons/material-symbols/queue-music';
	import favoriteIcon from '@iconify-icons/material-symbols/favorite';

	type Props = {
		type: 'song' | 'album' | 'playlist' | 'favorite';
	};

	let { type }: Props = $props();
	const icons = {
		album: albumIcon,
		playlist: queueMusicIcon,
		favorite: favoriteIcon
	};
</script>

<span class="empty-cover" aria-hidden="true">
	<span class="icon" class:favorite-icon={type === 'favorite'}>
		{#if type === 'song'}
			<Icon icon={musicNoteIcon} width="100%" height="100%" />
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
