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
	import type { PageProps } from '#route-types/(app)/albums/[id]';

	let { data }: PageProps = $props();

	const details = new Streamed(() => data.details);

	const playback = getContext<PlaybackSession>(PLAYBACK_CONTEXT);

	const activeTrackId = $derived(playback.snapshot?.currentTrack?.id ?? null);

	function playTracks({ tracks, index, isFiltered }: CollectionPlayRequest) {
		playback.library?.cancelPlaylist();
		if (data.isIllustrative) {
			playback.controller?.prepareQueue(tracks, index);

			return;
		}

		const albumId = details.value?.album.id;
		if (isFiltered || !albumId) {
			void playback.controller?.playQueue(tracks, index);
		} else {
			void playback.controller?.playContext({ type: 'Album', id: albumId }, tracks[index]);
		}
	}
</script>

<svelte:head
	><title>{details.value ? `${details.value.album.title} - Musify` : 'Musify'}</title></svelte:head
>

{#if details.errorMessage}
	<div data-page-content>
		<LoadError message={details.errorMessage} />
	</div>
{:else}
	{@const loaded = details.value}
	{#if details.isPending}
		<LoadingStatus label="Loading songs" />
	{/if}
	<!-- Another collection starts with its own search. -->
	{#key page.params.id}
		<CollectionDetail
			title={loaded?.album.title ?? 'Album title'}
			subtitle={loaded?.description ?? 'A short description'}
			coverSrc={loaded?.album.coverSrc}
			categoryLabel="ALBUM"
			visibility={loaded?.album.artist ?? 'Artist name'}
			tracks={loaded?.tracks ?? PLACEHOLDER_TRACKS}
			{activeTrackId}
			isIllustrative={data.isIllustrative}
			isPending={details.isPending}
			searchPlaceholder="Search this album"
			emptyState={{
				title: 'No songs in this album',
				description: 'Songs in this album will appear here.'
			}}
			onPlay={playTracks}
		/>
	{/key}
{/if}
