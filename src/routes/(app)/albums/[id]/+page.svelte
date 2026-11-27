<script lang="ts">
	import { getContext } from 'svelte';
	import { page } from '$app/state';

	import CollectionDetail from '#lib/components/collections/CollectionDetail.svelte';
	import { PLAYBACK_CONTEXT, type PlaybackSession } from '#lib/player/session.svelte.ts';
	import { resolveTheme, themeHref } from '#lib/theme/navigation';
	import type { CatalogTrack } from '#lib/types/music';
	import type { PageProps } from '#route-types/(app)/albums/[id]';

	let { data }: PageProps = $props();

	const playback = getContext<PlaybackSession>(PLAYBACK_CONTEXT);

	const activeTrackId = $derived(
		playback.snapshot?.queue[playback.snapshot.currentIndex]?.id ?? null
	);

	function playTracks(tracks: readonly CatalogTrack[], index: number) {
		playback.library?.cancelPlaylist();
		if (data.isIllustrative) {
			playback.controller?.prepareQueue(tracks, index);

			return;
		}

		void playback.controller?.playQueue(tracks, index);
	}
</script>

<svelte:head><title>{data.album.title} - Musify</title></svelte:head>

<CollectionDetail
	title={data.album.title}
	subtitle={data.description}
	coverSrc={data.album.coverSrc}
	categoryLabel="ALBUM"
	visibility={data.album.artist}
	tracks={data.tracks}
	{activeTrackId}
	isIllustrative={data.isIllustrative}
	searchPlaceholder="Search this album…"
	emptyState={{
		title: 'No songs in this album',
		description: 'Songs in this album will appear here.'
	}}
	exploreHref={themeHref('/explore', resolveTheme(page.url))}
	onPlay={playTracks}
/>
