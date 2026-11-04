<script lang="ts">
	import searchIcon from '@iconify-icons/ant-design/search-outlined';
	import { getContext } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';

	import HomeHero from '#lib/components/home/HomeHero.svelte';
	import RecentSongs from '#lib/components/home/RecentSongs.svelte';
	import CollectionShelf from '#lib/components/home/CollectionShelf.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import { PLAYBACK_CONTEXT, type PlaybackSession } from '#lib/player/session.svelte.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const isNoLoginPreview = $derived(
		data.isIllustrative && page.url.searchParams.get('homeState') === 'no-login'
	);
	const playback = getContext<PlaybackSession>(PLAYBACK_CONTEXT);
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
	<div class="discovery">
		<div class="hero-section" class:empty={!hasHomeContent}>
			<HomeHero
				stats={homeStats}
				anonymousPreview={isNoLoginPreview}
				exploreHref={page.url.searchParams.get('theme') === 'light'
					? '/explore?theme=light'
					: '/explore'}
				showActions={hasHomeContent}
				onListen={listenNow}
				canListen={!data.isIllustrative &&
					(data.home.recentTracks.length > 0 ||
						data.home.mixes.some((mix) => mix.tracks.length > 0))}
			/>
		</div>
		{#if hasHomeContent}
			<RecentSongs tracks={data.home.recentTracks} onSelect={selectTrack} />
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
				<div class="home-no-login">
					<EmptyState
						title="No podemos guardar tus gustos"
						description="No tienes una cuenta. Inicia sesión para guardar tus gustos y recibir recomendaciones personalizadas."
						icon={searchIcon}
						actionLabel="Iniciar sesión"
						actionHref="/auth/login?returnTo=%2F"
					/>
				</div>
			{:else}
				<div class="home-empty">
					<EmptyState
						title="You haven't explored anything yet."
						description="Discover new music and find something you'll love."
						icon={searchIcon}
						actionLabel="Explore music"
						actionHref={page.url.searchParams.get('theme') === 'light'
							? '/explore?theme=light'
							: '/explore'}
					/>
				</div>
			{/if}
		{/if}
	</div>
</div>

<style>
	.page-content {
		box-sizing: border-box;
		display: flex;
		align-items: flex-start;
		gap: 38px;
		padding: 17px 38px 0;
		width: 100%;
		height: 100%;
		min-height: 0;
		overflow: hidden;
	}

	.discovery {
		box-sizing: border-box;
		display: flex;
		flex: 0 1 calc(100% + var(--musify-page-gutter));
		flex-direction: column;
		gap: var(--musify-spacing-extra-large);
		min-width: 0;
		margin-right: calc(-1 * var(--musify-page-gutter));
		height: 100%;
		min-height: 0;
		overflow: auto;
		overscroll-behavior: contain;
		padding-bottom: var(--musify-spacing-extra-large);
	}

	@container application (max-width: 1024px) {
		.page-content {
			padding: 17px 38px 0 32px;
		}
	}
	@container application (max-width: 1024px) and (min-width: 769px) {
		.page-content {
			padding-top: 26px;
		}
	}

	@container application (max-width: 768px) {
		.page-content {
			padding: 16px 24px 0;
		}

		.hero-section {
			display: none;
		}

		.hero-section.empty {
			display: block;
		}
		.home-empty :global(.empty-state) {
			padding-inline: 0;
		}
		.home-empty :global(.empty-state h2) {
			font-size: var(--musify-font-size-large);
		}
		.home-empty :global(.empty-state p) {
			text-wrap: pretty;
		}
		.home-empty :global(.empty-state button) {
			min-height: 48px;
		}
		.home-no-login :global(.empty-state) {
			height: auto;
			min-height: 320px;
			padding: var(--musify-spacing-large);
			gap: var(--musify-spacing-medium);
		}
		.home-no-login :global(.empty-state h2) {
			font-size: var(--musify-font-size-large);
		}
		.home-no-login :global(.empty-state button) {
			min-height: 48px;
		}
	}
</style>
