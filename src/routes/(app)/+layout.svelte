<script lang="ts">
	import { onDestroy, setContext, untrack } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';

	import AppShell from '#lib/components/layout/AppShell.svelte';
	import BottomBar from '#lib/components/layout/BottomBar.svelte';
	import SideBar from '#lib/components/layout/SideBar.svelte';
	import TopBar from '#lib/components/layout/TopBar.svelte';
	import MusicContextMenu from '#lib/components/collections/MusicContextMenu.svelte';
	import NowPlayingQueue from '#lib/components/player/NowPlayingQueue.svelte';
	import PlayerBar from '#lib/components/player/PlayerBar.svelte';
	import PlaylistDeletionConfirmation from '#lib/components/playlists/PlaylistDeletionConfirmation.svelte';
	import { MusicCommands } from '#lib/collections/music-commands.svelte.ts';
	import { MUSIC_MENU_CONTEXT, MusicMenu } from '#lib/collections/music-menu.svelte.ts';
	import {
		ADMIN_LINKS,
		ADMINISTRATION_LINK,
		BACK_TO_APP_LINKS,
		describeRoute,
		isAdminRoute,
		loginHref,
		resolveAdminBottomLinks,
		resolveAppLinks,
		resolveBottomLinks,
		resolveProfileHref,
		resolveProfilePresentation
	} from '#lib/layout/navigation';
	import { writeSidebarCookie } from '#lib/layout/sidebar';
	import { NOTIFICATIONS_CONTEXT, NotificationCenter } from '#lib/notifications/center.svelte.ts';
	import { PLAYBACK_CONTEXT, PlaybackSession } from '#lib/player/session.svelte.ts';
	import { PlaylistDeletionFlow } from '#lib/playlists/deletion-flow.svelte.ts';
	import {
		PLAYLIST_MUTATION_CONTEXT,
		PlaylistMutationCoordinator,
		createPlaylistMutationState
	} from '#lib/playlists/mutations.svelte.ts';
	import { PlaylistTrackRemovalFlow } from '#lib/playlists/removal-flow.svelte.ts';
	import { resolveHref } from '#lib/utils/resolve-href';
	import { refreshData, Streamed } from '#lib/utils/streamed.svelte.ts';
	import type { LayoutProps } from '#route-types/(app)';

	// The API has no push delivery yet, so the unread badge is polled.
	const NOTIFICATION_POLL_MS = 30_000;

	let { data, children }: LayoutProps = $props();

	const lifetime = new AbortController();
	const playback = new PlaybackSession();
	const musicMenu = new MusicMenu();
	const playlistMutationState = $state(createPlaylistMutationState());
	const playlistMutations = new PlaylistMutationCoordinator(playlistMutationState);
	const notifications = new NotificationCenter({
		request: (input, init) => fetch(input, init),
		onPlaylistJoined: () => refreshData('app:playlists')
	});

	// Navigating anywhere resets the input to the URL query, so leaving search clears it.
	let searchText = $derived(page.url.searchParams.get('query') ?? '');
	let isSidebarCollapsed = $derived(data.isSidebarCollapsed);

	const userId = $derived(data.user?.sub ?? null);
	const isSignedIn = $derived(userId !== null);
	const library = new Streamed(
		() => data.playlists,
		() => userId ?? ''
	);
	const createdSongs = new Streamed(() => page.data.createdSongs);
	const playlists = $derived(library.value ?? []);

	const trackRemoval = new PlaylistTrackRemovalFlow({
		request: fetch,
		coordinator: playlistMutations,
		signal: lifetime.signal,
		onRemoved: () => refreshData('app:playlists')
	});
	const playlistDeletion = new PlaylistDeletionFlow({
		request: fetch,
		coordinator: playlistMutations,
		signal: lifetime.signal,
		onDeleted: async (target) => {
			if (activePlaylistId === target.id) {
				await goto(resolveHref('/library'), { invalidateAll: true });
			} else {
				await refreshData('app:playlists');
			}
		}
	});
	const commands = new MusicCommands({
		playback,
		request: fetch,
		signal: lifetime.signal,
		removal: trackRemoval,
		isSignedIn: () => isSignedIn,
		playlists: () => playlists,
		refreshPlaylists: () => refreshData('app:playlists'),
		onSignInRequired: () => {
			window.location.assign(resolveHref(loginHref(page.url.pathname + page.url.search)));
		}
	});

	setContext(PLAYBACK_CONTEXT, playback);
	setContext(MUSIC_MENU_CONTEXT, musicMenu);
	setContext(PLAYLIST_MUTATION_CONTEXT, playlistMutations);
	setContext(NOTIFICATIONS_CONTEXT, notifications);

	const routeId = $derived(page.route.id);
	const isAdmin = $derived(isAdminRoute(routeId));
	const isCreatedSongs = $derived(routeId === '/(app)/user/[id]/songs');
	const isNowPlaying = $derived(routeId === '/(app)/now-playing');
	const activePlaylistId = $derived(
		routeId === '/(app)/playlists/[id]' ? page.params.id : undefined
	);
	const route = $derived(
		describeRoute({ routeId, isSignedIn, creatorName: createdSongs.value?.creatorName })
	);
	const profile = $derived(resolveProfilePresentation(data.user, isSignedIn));
	const { currentTrack } = $derived(playback);

	onDestroy(() => lifetime.abort());

	// Signing in or out replaces the player, so nothing of one visitor reaches the next one.
	$effect(() => {
		const session = { isSignedIn: userId !== null };

		return untrack(() => playback.mount({ ...session, demoPlayback: data.demoPlayback }));
	});

	$effect(() => {
		const isActive = userId !== null;

		return untrack(() => {
			const cleanup = notifications.mount(isActive);
			const refresh = () => {
				if (document.visibilityState === 'visible') {
					void notifications.refreshCount();
				}
			};

			const timer = setInterval(refresh, NOTIFICATION_POLL_MS);
			document.addEventListener('visibilitychange', refresh);
			refresh();

			return () => {
				clearInterval(timer);
				document.removeEventListener('visibilitychange', refresh);
				cleanup();
			};
		});
	});

	function toggleSidebar() {
		isSidebarCollapsed = !isSidebarCollapsed;
		writeSidebarCookie({ isCollapsed: isSidebarCollapsed });
	}
</script>

{#snippet queueContent()}
	{#if currentTrack}
		<NowPlayingQueue {currentTrack} />
	{/if}
{/snippet}

<div class="theme" data-theme={data.theme}>
	<MusicContextMenu
		menu={musicMenu}
		{commands}
		{playback}
		{playlists}
		{playlistMutations}
		onDeletePlaylist={(target) => playlistDeletion.open(target)}
	/>

	<AppShell
		queue={currentTrack && isSignedIn ? queueContent : undefined}
		queueOpen={playback.isQueueOpen}
		scrollMode={isNowPlaying ? 'page' : 'regions'}
		hasPlayer={currentTrack !== null}
		isHome={routeId === '/(app)'}
		sidebarCollapsed={isSidebarCollapsed}
		nowPlaying={isNowPlaying}
		compactFullScreen={routeId === '/(app)/notifications'}
		hidePlayerAtCompact={routeId === '/(app)/albums/create'}
	>
		{#snippet sidebar()}
			{#if isAdmin}
				<SideBar
					title="Administration"
					navigationLabel="Administration navigation"
					activeHref={route.activeHref}
					links={ADMIN_LINKS}
					secondaryLinks={BACK_TO_APP_LINKS}
					collapsed={isSidebarCollapsed}
					onToggle={toggleSidebar}
				/>
			{:else}
				<SideBar
					title="Your library"
					navigationLabel="Main navigation"
					activeHref={route.activeHref}
					links={resolveAppLinks({ isSignedIn })}
					{playlists}
					playlistsPending={isSignedIn && library.isPending}
					footerLink={data.isAdministrator ? ADMINISTRATION_LINK : undefined}
					{activePlaylistId}
					collapsed={isSidebarCollapsed}
					onToggle={toggleSidebar}
				/>
			{/if}
		{/snippet}

		{#snippet bottomBar()}
			{#if isAdmin}
				<BottomBar
					links={resolveAdminBottomLinks(route.activeHref)}
					navigationLabel="Administration navigation"
				/>
			{:else}
				<BottomBar
					links={resolveBottomLinks({
						activeBottomLink: route.activeBottomLink,
						isSignedIn,
						isAdministrator: data.isAdministrator
					})}
				/>
			{/if}
		{/snippet}

		{#snippet topBar()}
			<TopBar
				greeting={isAdmin ? 'Administration' : profile.greeting}
				subtitle={route.subtitle}
				displayName={profile.displayName}
				initials={profile.initials}
				profileHref={resolveProfileHref(userId)}
				isAuthenticated={isSignedIn}
				showActions={!isCreatedSongs}
				showNotifications={isSignedIn && !isAdmin}
				showSearch={!isAdmin}
				variant={isAdmin ? 'admin' : 'default'}
				showSearchOnMobile={isCreatedSongs}
				bind:searchQuery={searchText}
				onSearch={(query) => {
					void goto(resolveHref(`/search?${new URLSearchParams({ query })}`));
				}}
				{notifications}
				notificationsHref="/notifications"
			/>
		{/snippet}

		{#snippet player()}
			<PlayerBar isAuthenticated={isSignedIn} />
		{/snippet}

		{@render children()}
	</AppShell>

	{#if playlistDeletion.target}
		<PlaylistDeletionConfirmation
			playlistName={playlistDeletion.target.name}
			isBusy={playlistDeletion.isBusy}
			isUncertain={playlistDeletion.isUncertain}
			errorMessage={playlistDeletion.errorMessage}
			onConfirm={() => void playlistDeletion.confirm()}
			onClose={() => playlistDeletion.close()}
		/>
	{/if}
</div>

<style>
	/* Only carries the theme tokens: the shell and the menus lay themselves out. */
	.theme {
		display: contents;
	}
</style>
