<script lang="ts">
	import { getContext } from 'svelte';
	import { page } from '$app/state';

	import { PLACEHOLDER_TRACKS } from '#lib/data/placeholders';
	import { Streamed } from '#lib/utils/streamed.svelte.ts';
	import LoadingStatus from '#lib/components/ui/LoadingStatus.svelte';
	import LoadError from '#lib/components/ui/LoadError.svelte';
	import CollectionDetail from '#lib/components/collections/CollectionDetail.svelte';
	import { PLAYBACK_CONTEXT, type PlaybackSession } from '#lib/player/session.svelte.ts';
	import type { CollectionPlayRequest } from '#lib/types/music-interaction';
	import type { PageProps } from '#route-types/(app)/mixes/[id]';

	let { data }: PageProps = $props();

	const mix = new Streamed(() => data.mix);

	const playback = getContext<PlaybackSession>(PLAYBACK_CONTEXT);

	const activeTrackId = $derived(
		playback.snapshot?.currentTrack?.id ?? data.illustrativePlayback?.tracks[0]?.id ?? null
	);

	function playTracks({ tracks, index, isFiltered }: CollectionPlayRequest) {
		playback.library?.cancelPlaylist();
		if (data.isIllustrative) {
			playback.controller?.prepareQueue(tracks, index);

			return;
		}

		const mixId = mix.value?.id;
		if (isFiltered || !mixId) {
			void playback.controller?.playQueue(tracks, index);
		} else {
			void playback.controller?.playContext({ type: 'Mix', id: mixId }, tracks[index]);
		}
	}
</script>

<svelte:head><title>{mix.value ? `${mix.value.title} - Musify` : 'Musify'}</title></svelte:head>

{#if mix.errorMessage}
	<div data-page-content>
		<LoadError message={mix.errorMessage} />
	</div>
{:else}
	{@const loaded = mix.value}
	{#if mix.isPending}
		<LoadingStatus label="Loading songs" />
	{/if}
	<!-- Another collection starts with its own search. -->
	{#key page.params.id}
		<CollectionDetail
			title={loaded?.title ?? 'Mix title'}
			subtitle={loaded ? loaded.subtitle : 'A short description'}
			coverSrc={loaded && 'coverSrc' in loaded ? loaded.coverSrc : undefined}
			categoryLabel="MIX"
			visibility="For you"
			tracks={loaded?.tracks ?? PLACEHOLDER_TRACKS}
			{activeTrackId}
			isIllustrative={data.isIllustrative}
			isPending={mix.isPending}
			searchPlaceholder="Search this mix"
			emptyState={{
				title: 'No songs in this mix',
				description: 'Songs for this mix will appear here.'
			}}
			onPlay={playTracks}
		/>
	{/key}
{/if}
