<script lang="ts">
	import searchIcon from '@iconify-icons/ant-design/search-outlined';
	import { getContext } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';

	import {
		PLACEHOLDER_COLLECTIONS,
		PLACEHOLDER_PLAYLISTS,
		PLACEHOLDER_TRACKS
	} from '#lib/data/placeholders';
	import { Streamed } from '#lib/utils/streamed.svelte.ts';
	import LoadingStatus from '#lib/components/ui/LoadingStatus.svelte';
	import LoadError from '#lib/components/ui/LoadError.svelte';
	import HomeHero from '#lib/components/home/HomeHero.svelte';
	import RecentSongs from '#lib/components/home/RecentSongs.svelte';
	import CollectionShelf from '#lib/components/home/CollectionShelf.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import { loginHref } from '#lib/layout/navigation';
	import { PLAYBACK_CONTEXT, type PlaybackSession } from '#lib/player/session.svelte.ts';
	import { resolveTheme, themeHref } from '#lib/theme/navigation';
	import type { PageProps } from '#route-types/(app)';
	import { resolveHref } from '#lib/utils/resolve-href';

	let { data }: PageProps = $props();
	const isNoLoginPreview = $derived(
		!data.user || (data.isIllustrative && page.url.searchParams.get('homeState') === 'no-login')
	);
	const playback = getContext<PlaybackSession>(PLAYBACK_CONTEXT);
	const theme = $derived(resolveTheme(page.url));
	const home = new Streamed(() => data.home);
	const recentTracks = $derived(
		home.value?.recentTracks ?? (home.isPending ? PLACEHOLDER_TRACKS.slice(0, 6) : [])
	);
	const mixes = $derived(
		home.value?.mixes ??
			(home.isPending ? PLACEHOLDER_COLLECTIONS.map((mix) => ({ ...mix, tracks: [] })) : [])
	);
	const playlists = $derived(
		home.value?.playlists ??
			(home.isPending
				? PLACEHOLDER_PLAYLISTS.map(({ id, name }) => ({ id, title: name, subtitle: '12 songs' }))
				: [])
	);
	const hasHomeContent = $derived(
		recentTracks.length > 0 || mixes.length > 0 || playlists.length > 0
	);
	const homeStats = $derived(
		home.value && hasHomeContent
			? home.value.stats
			: { newSongs: '0', listeningTime: '0h 0m', streak: '0 days' }
	);

	function selectTrack(trackId: string) {
		playback.library?.cancelPlaylist();
		const index = recentTracks.findIndex((track) => track.id === trackId);

		if (index >= 0) {
			if (data.isIllustrative) {
				playback.controller?.prepareQueue(recentTracks, index);
			} else {
				void playback.controller?.playQueue(recentTracks, index);
			}
		}
	}

	function listenNow() {
		playback.library?.cancelPlaylist();
		if (data.isIllustrative) {
			return;
		}

		const tracks = recentTracks.length
			? recentTracks
			: (mixes.find((mix) => mix.tracks.length)?.tracks ?? []);
		void playback.controller?.playQueue(tracks);
	}
</script>

<svelte:head><title>Musify</title></svelte:head>

<div data-page-content class="page-content">
	<div class="discovery">
		<div class="hero-section" class:empty={!hasHomeContent && !home.isPending}>
			<HomeHero
				stats={homeStats}
				anonymousPreview={isNoLoginPreview}
				showActions={hasHomeContent || home.isPending}
				isPending={home.isPending}
				onListen={listenNow}
				canListen={!data.isIllustrative &&
					(recentTracks.length > 0 || mixes.some((mix) => mix.tracks.length > 0))}
			/>
		</div>
		{#if home.errorMessage}
			<LoadError message={home.errorMessage} />
		{:else if home.isPending}
			<LoadingStatus label="Loading your music" />
		{/if}
		{#if hasHomeContent}
			<RecentSongs tracks={recentTracks} onSelect={selectTrack} />
			<CollectionShelf
				collections={mixes}
				variant="mixes"
				onSelect={(mixId) => {
					void goto(resolveHref(themeHref(`/mixes/${encodeURIComponent(mixId)}`, theme)));
				}}
			/>

			<CollectionShelf
				collections={playlists}
				variant="playlists"
				onSelect={(playlistId) => {
					void goto(resolveHref(themeHref(`/playlists/${encodeURIComponent(playlistId)}`, theme)));
				}}
			/>
		{:else}
			{#if isNoLoginPreview}
				<div class="home-no-login">
					<EmptyState
						title="No podemos guardar tus gustos"
						description="You are not signed in. Sign in to save your tastes and get personalized recommendations."
						icon={searchIcon}
						actionLabel="Sign in"
						onAction={() => window.location.assign(resolveHref(loginHref('/')))}
						badgeTone="raised"
					/>
				</div>
			{:else}
				<div class="home-empty">
					<EmptyState
						title="You haven't explored anything yet."
						description="Discover new music and find something you'll love."
						icon={searchIcon}
						badgeTone="raised"
					/>
				</div>
			{/if}
		{/if}
	</div>
</div>

<style>
	.page-content {
		--musify-home-page-column-gap-desktop: 38px;
		--musify-home-page-padding-inline-end-desktop: 38px;
		--musify-home-page-padding-inline-start-desktop: 22px;
		--musify-home-page-padding-block-start-tablet: 26px;
		--musify-home-page-padding-inline-tablet: var(--musify-page-gutter);
		--musify-home-page-padding-block-start-compact: 16px;
		--musify-home-page-padding-inline-compact: var(--musify-page-gutter);
		box-sizing: border-box;
		display: flex;
		align-items: flex-start;
		gap: var(--musify-home-page-column-gap-desktop);
		padding: var(--musify-page-top-inset) var(--musify-home-page-padding-inline-end-desktop) 0
			var(--musify-home-page-padding-inline-start-desktop);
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
			padding: var(--musify-home-page-padding-block-start-tablet)
				var(--musify-home-page-padding-inline-tablet) 0;
		}
		.home-empty {
			--musify-empty-state-padding-inline: 0px;
			--musify-empty-state-title-font-size: var(--musify-font-size-large);
			--musify-empty-state-description-text-wrap: pretty;
			--musify-empty-state-action-min-height: 48px;
		}
		.home-no-login {
			--musify-empty-state-height: auto;
			--musify-empty-state-min-height: 320px;
			--musify-empty-state-padding: var(--musify-spacing-large);
			--musify-empty-state-gap: var(--musify-spacing-medium);
			--musify-empty-state-title-font-size: var(--musify-font-size-large);
			--musify-empty-state-action-min-height: 48px;
		}
	}

	@container application (max-width: 600px) {
		.page-content {
			padding: var(--musify-home-page-padding-block-start-compact)
				var(--musify-home-page-padding-inline-compact) 0;
		}
	}
</style>
