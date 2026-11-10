<script lang="ts">
	import { page } from '$app/state';
	import { getContext } from 'svelte';

	import SongResults from '#lib/components/music/SongResults.svelte';
	import { PLAYBACK_CONTEXT, type PlaybackSession } from '#lib/player/session.svelte.ts';
	import type { PageProps } from '#route-types/(app)/user/[id]/songs';
	import { resolveTheme, themeHref } from '#lib/theme/navigation';

	let { data }: PageProps = $props();
	const playback = getContext<PlaybackSession>(PLAYBACK_CONTEXT);

	function selectTrack(trackId: string) {
		if (data.isIllustrative) {
			return;
		}

		const index = data.createdSongs.tracks.findIndex((track) => track.id === trackId);
		if (index < 0) {
			return;
		}

		playback.library?.cancelPlaylist();
		void playback.controller?.playQueue(data.createdSongs.tracks, index);
	}
</script>

<svelte:head><title>Created songs - Musify</title></svelte:head>

<div data-page-content class="created-songs">
	<a href={themeHref(`/user/${encodeURIComponent(page.params.id ?? '')}`, resolveTheme(page.url))}
		>Back to profile</a
	>
	<section aria-labelledby="songs-heading">
		<h2 id="songs-heading">
			{data.createdSongs.tracks.length}
			{data.createdSongs.tracks.length === 1 ? 'song' : 'songs'}
		</h2>
		<SongResults
			tracks={data.createdSongs.tracks}
			playbackUnavailable={data.isIllustrative}
			onSelect={selectTrack}
		/>
	</section>
</div>

<style>
	.created-songs {
		box-sizing: border-box;
		height: 100%;
		overflow: auto;
		padding: 17px 38px 24px;
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-medium);
	}

	a {
		color: var(--musify-color-accent-primary);
		font-size: var(--musify-font-size-label);
		font-weight: 500;
		line-height: var(--musify-line-height-heading-small);
	}

	section {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-medium);
	}

	h2 {
		margin: 0;
		font-size: var(--musify-font-size-heading-medium);
		font-weight: 600;
		line-height: var(--musify-line-height-size28);
		letter-spacing: var(--musify-letter-spacing-tight02);
	}

	@container application (max-width: 1024px) {
		.created-songs {
			padding: var(--musify-spacing-medium) var(--musify-spacing-large) var(--musify-spacing-large);
		}
		.created-songs a {
			text-decoration: none;
		}
		.created-songs :global(.songs) {
			gap: var(--musify-spacing-extra-small);
		}
		.created-songs :global(.songs button) {
			height: 56px;
			padding: var(--musify-spacing-small) var(--musify-spacing-extra-small);
			gap: var(--musify-spacing-extra-small);
		}
		.created-songs :global(.songs button:nth-child(5)) {
			margin-top: var(--musify-spacing-extra-small);
		}
		.created-songs :global(.songs .cover) {
			flex-basis: 32px;
			width: 32px;
			height: 32px;
		}
	}
</style>
