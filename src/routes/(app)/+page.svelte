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
	import { resolveTheme, themeHref } from '#lib/theme/navigation';
	import type { PageProps } from '#route-types/(app)';

	let { data }: PageProps = $props();
	const isNoLoginPreview = $derived(
		(!data.user && !data.isIllustrative) ||
			(data.isIllustrative && page.url.searchParams.get('homeState') === 'no-login')
	);
	const playback = getContext<PlaybackSession>(PLAYBACK_CONTEXT);
	const theme = $derived(resolveTheme(page.url));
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

<div data-page-content data-scrollbar="hidden" class="page-content">
	<div class="discovery" data-scrollbar="hidden">
		<div class="hero-section" class:empty={!hasHomeContent}>
			<HomeHero
				stats={homeStats}
				anonymousPreview={isNoLoginPreview}
				exploreHref={themeHref('/explore', theme)}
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
				onSelect={(mixId) => {
					void goto(themeHref(`/mixes/${encodeURIComponent(mixId)}`, theme));
				}}
			/>

			<CollectionShelf
				collections={data.home.playlists}
				variant="playlists"
				onSelect={(playlistId) => {
					void goto(themeHref(`/playlists/${encodeURIComponent(playlistId)}`, theme));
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
						onAction={() => window.location.assign('/auth/login?returnTo=%2F')}
					/>
				</div>
			{:else}
				<div class="home-empty">
					<EmptyState
						title="You haven't explored anything yet."
						description="Discover new music and find something you'll love."
						icon={searchIcon}
						actionLabel="Explore music"
						actionHref={themeHref('/explore', theme)}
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
		padding: var(--musify-page-top-inset) 38px 0 22px;
		width: 100%;
		height: 100%;
		min-height: 0;
		overflow: hidden;
	}

	.discovery {
		box-sizing: border-box;
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: var(--musify-spacing-extra-large);
		min-width: 0;
		height: 100%;
		min-height: 0;
		overflow: auto;
		overscroll-behavior: contain;
		padding-bottom: var(--musify-spacing-extra-large);
	}

	@container application (min-width: 1025px) {
		.page-content {
			display: block;
		}
		.discovery {
			height: auto;
			overflow: visible;
			gap: var(--musify-spacing-medium);
			padding-bottom: 0;
		}
	}

	@container application (max-width: 1024px) {
		.page-content {
			padding: 26px 32px 0;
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

	@container application (max-width: 600px) {
		.page-content {
			padding: 16px 24px 0;
		}

		.hero-section {
			display: none;
		}

		.hero-section.empty {
			display: block;
		}
	}
</style>
