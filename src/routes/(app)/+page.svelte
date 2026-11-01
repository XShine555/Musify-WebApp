<script lang="ts">
	import searchIcon from '@iconify-icons/ant-design/search-outlined';
	import { getContext } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';

	import HomeHero from '#lib/components/home/HomeHero.svelte';
	import RecentSongs from '#lib/components/home/RecentSongs.svelte';
	import CollectionShelf from '#lib/components/home/CollectionShelf.svelte';
	import FeaturedPlaylist from '#lib/components/home/FeaturedPlaylist.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import NowPlayingQueue from '#lib/components/player/NowPlayingQueue.svelte';
	import { PLAYBACK_CONTEXT, type PlaybackSession } from '#lib/player/session.svelte.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const isNoLoginPreview = $derived(
		data.isIllustrative && page.url.searchParams.get('homeState') === 'no-login'
	);
	const playback = getContext<PlaybackSession>(PLAYBACK_CONTEXT);
	const snapshot = $derived(playback.snapshot);
	const currentTrack = $derived(
		snapshot?.queue[snapshot.currentIndex] ?? data.home.initialPlayback?.tracks[0] ?? null
	);
	const upcomingTracks = $derived(
		snapshot?.queue.slice(snapshot.currentIndex + 1) ??
			data.home.initialPlayback?.tracks.slice(1) ??
			[]
	);
	const hasHomeContent = $derived(
		data.home.recentTracks.length > 0 ||
			data.home.mixes.length > 0 ||
			data.home.playlists.length > 0
	);
	const homeStats = $derived(
		hasHomeContent ? data.home.stats : { newSongs: '0', listeningTime: '0h 0m', streak: '0 days' }
	);

	function selectTrack(trackId: string) {
		playback.library?.cancelPlaylist();
		const index = data.home.recentTracks.findIndex((track) => track.id === trackId);

		if (index >= 0) {
			if (data.isIllustrative) {
				playback.controller?.prepareQueue(data.home.recentTracks, index);
			} else {
				void playback.controller?.playQueue(data.home.recentTracks, index);
			}
		}
	}

	function playMix(mixId: string) {
		playback.library?.cancelPlaylist();
		const mix = data.home.mixes.find((collection) => collection.id === mixId);

		if (mix?.tracks.length) {
			void playback.controller?.playQueue(mix.tracks);
		}
	}

	function listenNow() {
		playback.library?.cancelPlaylist();
		if (data.isIllustrative) {
			return;
		}

		const tracks = data.home.recentTracks.length
			? data.home.recentTracks
			: (data.home.mixes.find((mix) => mix.tracks.length)?.tracks ?? []);
		void playback.controller?.playQueue(tracks);
	}
</script>

<svelte:head><title>Home - Musify</title></svelte:head>

<div class="page-content">
	<div class="discovery" data-scrollbar="hidden">
		<HomeHero
			stats={homeStats}
			anonymousPreview={isNoLoginPreview}
			exploreHref={page.url.searchParams.get('theme') === 'light'
				? '/explore?theme=light'
				: '/explore'}
			showActions={hasHomeContent}
			onListen={listenNow}
			canListen={!data.isIllustrative &&
				(data.home.recentTracks.length > 0 || data.home.mixes.some((mix) => mix.tracks.length > 0))}
		/>
		{#if hasHomeContent}
			<RecentSongs tracks={data.home.recentTracks} onSelect={selectTrack} />

			{#if data.home.featured}
				<FeaturedPlaylist
					playbackUnavailable
					playlist={data.home.featured.playlist}
					metadata={data.home.featured.metadata}
					mostPlayedTracks={data.home.featured.mostPlayedTracks}
					onPlay={() => selectTrack(data.home.recentTracks[0].id)}
					onShuffle={() =>
						selectTrack(
							data.home.recentTracks[Math.floor(Math.random() * data.home.recentTracks.length)].id
						)}
					onSelectTrack={selectTrack}
				/>
			{/if}
			<CollectionShelf
				collections={data.home.mixes}
				variant="mixes"
				onSelect={playMix}
				disabledCollectionIds={data.home.mixes
					.filter((mix) => !mix.tracks.length)
					.map((mix) => mix.id)}
			/>

			<CollectionShelf
				collections={data.home.playlists}
				variant="playlists"
				onSelect={(playlistId) => {
					const themeQuery = page.url.searchParams.get('theme') === 'light' ? '?theme=light' : '';
					void goto(`/playlists/${encodeURIComponent(playlistId)}${themeQuery}`);
				}}
			/>
		{:else}
			{#if isNoLoginPreview}
				<EmptyState
					title="No podemos guardar tus gustos"
					description="No tienes una cuenta. Inicia sesión para guardar tus gustos y recibir recomendaciones personalizadas."
					icon={searchIcon}
					actionLabel="Iniciar sesión"
					actionHref="/auth/login?returnTo=%2F"
				/>
			{:else}
				<EmptyState
					title="You haven't explored anything yet."
					description="Discover new music and find something you'll love."
					icon={searchIcon}
					actionLabel="Explore music"
					actionHref={page.url.searchParams.get('theme') === 'light'
						? '/explore?theme=light'
						: '/explore'}
				/>
			{/if}
		{/if}
	</div>

	{#if playback.isQueueOpen && currentTrack}
		<div class="queue">
			<NowPlayingQueue
				{currentTrack}
				tracks={upcomingTracks}
				isLiked={Boolean(playback.librarySnapshot?.likedTrackIds?.includes(currentTrack.id))}
				likePending={data.isIllustrative ||
					!playback.librarySnapshot?.likedTrackIds ||
					Boolean(playback.librarySnapshot?.pendingLikeId)}
				onClose={() => {
					playback.isQueueOpen = false;
				}}
				onLike={() => {
					if (!data.isIllustrative) {
						void playback.library?.toggleLike(currentTrack.id);
					}
				}}
			/>
		</div>
	{/if}
</div>

<style>
	.page-content {
		box-sizing: border-box;
		display: flex;
		align-items: flex-start;
		gap: 27px;
		padding: 17px 40px 32px 38px;
		width: 100%;
		height: 100%;
		min-height: 0;
		overflow: hidden;
	}

	.discovery {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: var(--musify-spacing-extra-large);
		min-width: 0;
		height: 100%;
		min-height: 0;
		overflow: auto;
		overscroll-behavior: contain;
	}

	.queue {
		flex: 0 0 285px;
		height: 100%;
		min-height: 0;
	}

	@container application (max-width: 1024px) {
		.page-content {
			padding: 17px 32px 32px;
		}
		.queue {
			display: none;
		}
	}
</style>
