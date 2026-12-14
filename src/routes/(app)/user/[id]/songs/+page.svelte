<script lang="ts">
	import { page } from '$app/state';
	import { getContext } from 'svelte';

	import { PLACEHOLDER_TRACKS } from '#lib/data/placeholders';
	import { Streamed } from '#lib/utils/streamed.svelte.ts';
	import LoadingStatus from '#lib/components/ui/LoadingStatus.svelte';
	import LoadError from '#lib/components/ui/LoadError.svelte';
	import SongResults from '#lib/components/catalog/SongResults.svelte';
	import { PLAYBACK_CONTEXT, type PlaybackSession } from '#lib/player/session.svelte.ts';
	import type { PageProps } from '#route-types/(app)/user/[id]/songs';
	import { resolveTheme, themeHref } from '#lib/theme/navigation';
	import { resolveHref } from '#lib/utils/resolve-href';

	let { data }: PageProps = $props();
	const playback = getContext<PlaybackSession>(PLAYBACK_CONTEXT);

	const createdSongs = new Streamed(() => data.createdSongs);
	const tracks = $derived(
		createdSongs.value?.tracks ?? (createdSongs.isPending ? PLACEHOLDER_TRACKS : [])
	);
	const creatorName = $derived(createdSongs.value?.creatorName.trim() ?? '');

	function selectTrack(trackId: string) {
		if (data.isIllustrative) {
			return;
		}

		const index = tracks.findIndex((track) => track.id === trackId);
		if (index < 0) {
			return;
		}

		playback.library?.cancelPlaylist();
		void playback.controller?.playQueue(tracks, index);
	}
</script>

<svelte:head
	><title>{creatorName ? `Songs by ${creatorName}` : 'Created songs'} - Musify</title></svelte:head
>

<div data-page-content class="created-songs">
	<a
		href={resolveHref(
			themeHref(`/user/${encodeURIComponent(page.params.id ?? '')}`, resolveTheme(page.url))
		)}>Back to profile</a
	>
	<section aria-labelledby="songs-heading">
		<h2 id="songs-heading">
			{#if createdSongs.value}
				{tracks.length}
				{tracks.length === 1 ? 'song' : 'songs'}
			{:else}
				Songs
			{/if}
		</h2>
		{#if createdSongs.isPending}
			<LoadingStatus label="Loading songs" />
		{/if}
		{#if createdSongs.errorMessage}
			<LoadError message={createdSongs.errorMessage} />
		{:else}
			<SongResults {tracks} playbackUnavailable={data.isIllustrative} onSelect={selectTrack} />
		{/if}
	</section>
</div>

<style>
	.created-songs {
		--musify-created-songs-padding-block-start-desktop: var(--musify-spacing-large);
		--musify-created-songs-padding-inline-desktop: var(--musify-spacing-large);
		--musify-created-songs-padding-block-end-desktop: var(--musify-spacing-large);
		--musify-card-background: var(--musify-color-bg-raised);
		--musify-song-results-gap: var(--musify-spacing-small);
		--musify-song-results-padding-inline: var(--musify-spacing-medium);
		box-sizing: border-box;
		height: 100%;
		overflow: auto;
		padding: var(--musify-created-songs-padding-block-start-desktop)
			var(--musify-created-songs-padding-inline-desktop)
			var(--musify-created-songs-padding-block-end-desktop);
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-medium);
	}

	a {
		color: var(--musify-color-accent-primary);
		font-size: var(--musify-font-size-label);
		font-weight: var(--musify-font-weight-medium);
		line-height: var(--musify-line-height-heading-small);
		text-decoration: none;
	}

	section {
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-medium);
	}

	h2 {
		margin: 0;
		font-size: var(--musify-font-size-heading-medium);
		font-weight: var(--musify-font-weight-semi-bold);
		line-height: var(--musify-line-height-size28);
		letter-spacing: var(--musify-letter-spacing-tight02);
	}

	@container application (max-width: 1024px) {
		.created-songs {
			--musify-card-background: var(--musify-color-bg-surface);
			padding: var(--musify-spacing-medium) var(--musify-page-gutter) var(--musify-spacing-large);
			--musify-song-results-gap: var(--musify-spacing-extra-small);
			--musify-song-results-padding-block: var(--musify-spacing-small);
			--musify-song-results-padding-inline: var(--musify-spacing-small);
		}
	}
</style>
