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
		song: musicNoteIcon,
		album: albumIcon,
		playlist: queueMusicIcon,
		favorite: favoriteIcon
	};
</script>

<span class="empty-cover" aria-hidden="true">
	<span class="icon" class:favorite-icon={type === 'favorite'}>
		<Icon icon={icons[type]} />
	</span>
</span>

<style>
	.empty-cover {
		--musify-empty-cover-radius-default: 13px;
		--musify-empty-cover-icon-size-max-default: 56px;
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 100%;
		border-radius: var(--musify-empty-cover-radius, var(--musify-empty-cover-radius-default));
		background: var(--musify-color-bg-image-placeholder);
		overflow: hidden;
	}

	.icon {
		--musify-empty-cover-icon-share: 35%;
		display: var(--musify-empty-cover-icon-display, block);
		width: min(
			var(--musify-empty-cover-icon-size-max, var(--musify-empty-cover-icon-size-max-default)),
			var(--musify-empty-cover-icon-share)
		);
		aspect-ratio: 1;
		color: var(--musify-color-text-primary);
	}

	/* The heart artwork fills 5/14 of the cover, a little more than the other icons. */
	.icon.favorite-icon {
		--musify-empty-cover-icon-share: 35.7142857%;
	}

	.icon :global(svg) {
		display: block;
		width: 100%;
		height: 100%;
	}
</style>
