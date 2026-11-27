<script lang="ts">
	import { getContext } from 'svelte';
	import { page } from '$app/state';

	import CollectionDetail from '#lib/components/collections/CollectionDetail.svelte';
	import { PLAYBACK_CONTEXT, type PlaybackSession } from '#lib/player/session.svelte.ts';
	import { resolveTheme, themeHref } from '#lib/theme/navigation';
	import type { CatalogTrack } from '#lib/types/music';
	import type { PageProps } from '#route-types/(app)/mixes/[id]';

	let { data }: PageProps = $props();

	const playback = getContext<PlaybackSession>(PLAYBACK_CONTEXT);

	const activeTrackId = $derived(
		playback.snapshot?.queue[playback.snapshot.currentIndex]?.id ??
			data.illustrativePlayback?.tracks[0]?.id ??
			null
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

<svelte:head><title>{data.mix.title} - Musify</title></svelte:head>

<CollectionDetail
	title={data.mix.title}
	subtitle={data.mix.subtitle}
	coverSrc={'coverSrc' in data.mix ? data.mix.coverSrc : undefined}
	categoryLabel="MIX"
	visibility="For you"
	tracks={data.mix.tracks}
	{activeTrackId}
	isIllustrative={data.isIllustrative}
	searchPlaceholder="Search this mix…"
	emptyState={{
		title: 'No songs in this mix',
		description: 'Songs for this mix will appear here.'
	}}
	exploreHref={themeHref('/explore', resolveTheme(page.url))}
	onPlay={playTracks}
/>
