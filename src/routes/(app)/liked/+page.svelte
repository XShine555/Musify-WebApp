<script lang="ts">
	import { getContext } from 'svelte';
	import { invalidate } from '$app/navigation';
	import { page } from '$app/state';
	import searchIcon from '@iconify-icons/ant-design/search-outlined';

	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import CollectionHeader from '#lib/components/music/CollectionHeader.svelte';
	import CollectionTabs from '#lib/components/music/CollectionTabs.svelte';
	import SongTable from '#lib/components/music/SongTable.svelte';
	import { PLAYBACK_CONTEXT, type PlaybackSession } from '#lib/player/session.svelte.ts';
	import type { PageProps } from '#route-types/(app)/liked';

	let { data }: PageProps = $props();
	const playback = getContext<PlaybackSession>(PLAYBACK_CONTEXT);
	let query = $state('');
	let previousMembership: string | null = null;

	const tracks = $derived(
		data.favorites.tracks.filter(
			(track) =>
				data.isIllustrative ||
				!playback.librarySnapshot?.likedTrackIds ||
				playback.librarySnapshot.likedTrackIds.includes(track.id)
		)
	);
	const filteredTracks = $derived(
		tracks.filter((track) =>
			`${track.title} ${track.artist}`.toLowerCase().includes(query.trim().toLowerCase())
		)
	);
	const durationSeconds = $derived(
		tracks.reduce((total, track) => total + track.durationSeconds, 0)
	);
	const removalPending = $derived(
		data.isIllustrative ||
			!playback.librarySnapshot?.likedTrackIds ||
			Boolean(playback.librarySnapshot.pendingLikeId)
	);

	$effect(() => {
		const likedTrackIds = playback.librarySnapshot?.likedTrackIds;
		if (!likedTrackIds || data.isIllustrative) {
			return;
		}

		const membership = JSON.stringify([...likedTrackIds].sort());
		if (previousMembership !== null && previousMembership !== membership) {
			void invalidate('app:favorites');
		}
		previousMembership = membership;
	});

	function selectTrack(index: number) {
		playback.library?.cancelPlaylist();
		if (data.isIllustrative) {
			playback.controller?.prepareQueue(filteredTracks, index);
			return;
		}

		void playback.controller?.playQueue(filteredTracks, index);
	}

	function removeTrack(trackId: string) {
		if (removalPending || !playback.librarySnapshot?.likedTrackIds?.includes(trackId)) {
			return;
		}

		void playback.library?.toggleLike(trackId);
	}
</script>

<svelte:head><title>Favorites - Musify</title></svelte:head>

<div class="favorites" class:has-favorites={tracks.length > 0}>
	<CollectionHeader
		title="Favorites"
		description="Your favorite songs in one playlist"
		count={tracks.length}
		{durationSeconds}
		visibility="Private"
	/>
	{#if tracks.length}<CollectionTabs />{/if}

	<section class="songs" class:empty={!tracks.length} aria-label="Favorite songs">
		{#if tracks.length}
			<div class="song-list">
				<SongTable
					tracks={filteredTracks}
					bind:query
					playbackUnavailable={data.isIllustrative}
					{removalPending}
					onSelect={selectTrack}
					onRemove={removeTrack}
				/>
			</div>
		{:else}
			<div class="empty-area">
				<EmptyState
					title="No favorites yet"
					description="Save the songs you love and they’ll show up here."
					icon={searchIcon}
					actionLabel="Explore music"
					actionHref={page.url.searchParams.get('theme') === 'light'
						? '/explore?theme=light'
						: '/explore'}
					actionSize="medium"
					contentSized
					badgeTone="raised"
				/>
			</div>
		{/if}
	</section>
</div>

<style>
	.favorites {
		box-sizing: border-box;
		height: 100%;
		min-height: 0;
		overflow-y: auto;
		padding: 17px 38px 24px;
		display: flex;
		flex-direction: column;
		gap: var(--musify-spacing-medium);
	}
	.songs {
		flex-shrink: 0;
		min-width: 0;
	}
	.songs.empty {
		display: grid;
		min-height: 480px;
		background: var(--musify-color-bg-surface);
		border-radius: var(--musify-radius-large);
	}
	.empty-area {
		display: grid;
		place-items: center;
		padding: 40px;
	}
</style>
