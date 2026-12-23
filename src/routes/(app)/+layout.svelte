<script lang="ts">
	import { onDestroy, setContext, untrack } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';

	import { refreshData, Streamed } from '#lib/utils/streamed.svelte.ts';
	import AppShell from '#lib/components/layout/AppShell.svelte';
	import SideBar from '#lib/components/layout/SideBar.svelte';
	import BottomBar from '#lib/components/layout/BottomBar.svelte';
	import TopBar from '#lib/components/layout/TopBar.svelte';
	import PlayerBar from '#lib/components/player/PlayerBar.svelte';
	import NowPlayingQueue from '#lib/components/player/NowPlayingQueue.svelte';
	import MusicContextMenu from '#lib/components/collections/MusicContextMenu.svelte';
	import PlaylistDeletionConfirmation from '#lib/components/playlists/PlaylistDeletionConfirmation.svelte';
	import { NOTIFICATIONS_CONTEXT, NotificationCenter } from '#lib/notifications/center.svelte.ts';
	import { PlaylistDeletionFlow } from '#lib/playlists/deletion-flow.svelte.ts';
	import { PlaylistTrackRemovalFlow } from '#lib/playlists/removal-flow.svelte.ts';
	import {
		PLAYLIST_MUTATION_CONTEXT,
		PlaylistMutationCoordinator,
		createPlaylistMutationState
	} from '#lib/playlists/mutations.svelte.ts';
	import { MusicCommands } from '#lib/collections/music-commands.svelte.ts';
	import { PreviewPlaybackController } from '#lib/player/preview-playback-controller';
	import {
		PLAYBACK_CONTEXT,
		PlaybackSession,
		type PlaybackMode
	} from '#lib/player/session.svelte.ts';
	import {
		loginHref,
		resolveAdminBottomLinks,
		resolveAdminLinks,
		resolveAdministrationLink,
		resolveAppLinks,
		resolveAppRouteMetadata,
		resolveBackToAppLinks,
		resolveBottomLinks,
		resolveProfilePresentation
	} from '#lib/layout/navigation';
	import { ROUTE_HEADING_CONTEXT, type RouteHeading } from '#lib/layout/route-heading';
	import { writeSidebarCookie } from '#lib/layout/sidebar';
	import { themeHref } from '#lib/theme/navigation';
	import type { LayoutProps } from '#route-types/(app)';
	import { resolveHref } from '#lib/utils/resolve-href';
	import { resolveRouteCase } from '#lib/utils/route-case';

	// The API has no push delivery yet, so the unread badge is polled.
	const NOTIFICATION_POLL_MS = 30_000;

	let { data, children }: LayoutProps = $props();

	const lifetime = new AbortController();
	const playback = new PlaybackSession();
	const playlistMutationState = $state(createPlaylistMutationState());
	const playlistMutations = new PlaylistMutationCoordinator(playlistMutationState);
	const notifications = new NotificationCenter({
		request: (input, init) => fetch(input, init),
		onPlaylistJoined: () => refreshData('app:playlists')
	});
	const routeHeading = $state<RouteHeading>({ subtitle: null });

	// Navigating anywhere resets the input to the URL query, so leaving search clears it.
	let searchText = $derived(page.url.searchParams.get('query') ?? '');
	const library = new Streamed(
		() => data.playlists,
		() => data.user?.sub ?? ''
	);
	const home = new Streamed(() => page.data.home);
	const createdSongs = new Streamed(() => page.data.createdSongs);
	const trackRemoval = new PlaylistTrackRemovalFlow({
		request: fetch,
		coordinator: playlistMutations,
		signal: lifetime.signal,
		isIllustrative: () => data.isIllustrative,
		onRemoved: () => refreshData('app:playlists')
	});
	const playlistDeletion = new PlaylistDeletionFlow({
		request: fetch,
		coordinator: playlistMutations,
		signal: lifetime.signal,
		isIllustrative: () => data.isIllustrative,
		onDeleted: async (target) => {
			if (routeMetadata.activePlaylistId === target.id) {
				await goto(resolveHref(themeHref('/library', theme)), { invalidateAll: true });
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
		isIllustrative: () => data.isIllustrative,
		isSignedIn: () => Boolean(data.user),
		playlists: () => playlists,
		refreshPlaylists: () => refreshData('app:playlists'),
		onSignInRequired: () => {
			window.location.assign(resolveHref(loginHref(page.url.pathname + page.url.search)));
		}
	});
	let isSidebarCollapsed = $derived(data.isSidebarCollapsed);

	setContext(PLAYBACK_CONTEXT, playback);
	setContext(PLAYLIST_MUTATION_CONTEXT, playlistMutations);
	setContext(NOTIFICATIONS_CONTEXT, notifications);
	setContext(ROUTE_HEADING_CONTEXT, routeHeading);

	const playlists = $derived(library.value ?? []);
	const playbackIdentity = $derived(
		data.isIllustrative ? 'illustrative' : (data.user?.sub ?? 'anonymous')
	);
	// The address keeps the letter case it was typed with, while routes match without regard to it.
	const pathname = $derived(resolveRouteCase(page.url.pathname) ?? page.url.pathname);
	const routeMetadata = $derived(
		resolveAppRouteMetadata({
			url: { pathname, searchParams: page.url.searchParams },
			hasUser: Boolean(data.user),
			userId: data.user?.sub ?? null,
			isIllustrative: data.isIllustrative,
			hasProfile: Boolean(page.data.profile),
			hasCreatedSongs: Boolean(page.data.createdSongs),
			createdSongsCreatorName: createdSongs.value?.creatorName,
			uploadSubtitle: routeHeading.subtitle,
			playlistId: page.params.id
		})
	);
	const theme = $derived(routeMetadata.theme);
	const profilePresentation = $derived(
		resolveProfilePresentation(data.user, routeMetadata.hasAuthenticatedSession)
	);
	const snapshot = $derived(playback.snapshot);
	const initialPlayback = $derived(home.value?.initialPlayback ?? data.illustrativePlayback);
	const currentTrack = $derived(snapshot?.currentTrack ?? initialPlayback?.tracks[0] ?? null);
	const upcomingTracks = $derived(
		snapshot?.queue.slice(snapshot.currentIndex + 1) ?? initialPlayback?.tracks.slice(1) ?? []
	);
	const isCurrentTrackLiked = $derived(
		Boolean(currentTrack && playback.librarySnapshot?.likedTrackIds?.includes(currentTrack.id))
	);
	const isLikePending = $derived(
		data.isIllustrative ||
			!playback.librarySnapshot?.likedTrackIds ||
			Boolean(playback.librarySnapshot?.pendingLikeId)
	);
	const sidebarPlaylists = $derived(routeMetadata.hasAuthenticatedSession ? playlists : []);
	const appLinks = $derived(resolveAppLinks(routeMetadata));
	const administrationLink = $derived(
		resolveAdministrationLink({ route: routeMetadata, isAdministrator: data.isAdministrator })
	);
	const adminLinks = $derived(resolveAdminLinks(routeMetadata));
	const backToAppLinks = $derived(resolveBackToAppLinks(routeMetadata));
	const adminBottomLinks = $derived(resolveAdminBottomLinks(routeMetadata));
	const bottomLinks = $derived(
		resolveBottomLinks({ route: routeMetadata, isAdministrator: data.isAdministrator })
	);

	onDestroy(() => {
		lifetime.abort();
	});

	$effect(() => {
		const identity = playbackIdentity;
		const isIllustrative = identity === 'illustrative';
		let playbackMode: PlaybackMode = 'remote';

		if (isIllustrative) {
			playbackMode = 'illustrative';
		} else if (identity === 'anonymous') {
			playbackMode = 'anonymous';
		}

		return untrack(() => {
			const initialPlayback = data.illustrativePlayback;
			const cleanup = playback.mount({
				mode: playbackMode,
				fallbackVolume: initialPlayback?.volume ?? 1
			});
			if (isIllustrative && initialPlayback) {
				playback.controller?.prepareQueue(
					initialPlayback.tracks,
					0,
					initialPlayback.positionSeconds
				);
				if (playback.controller instanceof PreviewPlaybackController) {
					playback.controller.prepareDevices(initialPlayback.devices, initialPlayback.thisDeviceId);
				}
			}

			return cleanup;
		});
	});

	$effect(() => {
		const identity = playbackIdentity;

		return untrack(() => {
			if (identity === 'illustrative') {
				if (data.user) {
					notifications.showPreview(data.illustrativeNotifications);
				}

				return;
			}

			const cleanup = notifications.mount(identity !== 'anonymous');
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
		<NowPlayingQueue
			{currentTrack}
			tracks={upcomingTracks}
			entryIds={snapshot?.entryIds.slice(snapshot.currentIndex + 1) ?? []}
			sections={snapshot?.sections.slice(snapshot.currentIndex + 1) ?? []}
			context={snapshot?.context ?? null}
			isAutoplayEnabled={snapshot?.isAutoplayEnabled ?? true}
			onAutoplayChange={(isEnabled) => playback.controller?.setAutoplay(isEnabled)}
			isIllustrative={data.isIllustrative}
			nowPlayingHref={themeHref('/now-playing', theme)}
			onClear={() => playback.controller?.clearUpcoming()}
			onMove={({ entryId, beforeEntryId }) =>
				playback.controller?.moveEntry(entryId, beforeEntryId)}
			isLiked={isCurrentTrackLiked}
			likePending={isLikePending}
			onClose={() => {
				playback.isQueueOpen = false;
			}}
			onLike={() => {
				if (!data.isIllustrative) {
					void playback.library?.toggleLike(currentTrack.id);
				}
			}}
		/>
	{/if}
{/snippet}

<MusicContextMenu
	{playlists}
	mixes={home.value?.mixes ?? []}
	{playlistMutations}
	{playback}
	{theme}
	isIllustrative={data.isIllustrative}
	pendingPlaylistId={commands.pendingPlaylistId}
	pendingTrackId={commands.pendingTrackId}
	bind:message={commands.message}
	onAction={(item, action) => commands.runAction(item, action)}
	onAddTrack={(playlistId, track) => void commands.addTrackToPlaylist(playlistId, track)}
	onDeletePlaylist={(target) => playlistDeletion.open(target)}
	onRemoveTrack={(playlistId, track) => void commands.removeTrackFromPlaylist(playlistId, track)}
/>

<AppShell
	queue={currentTrack && data.user ? queueContent : undefined}
	queueOpen={playback.isQueueOpen}
	{theme}
	scrollMode={routeMetadata.isNowPlaying ? 'page' : 'regions'}
	hasPlayer={Boolean(currentTrack) && !routeMetadata.isEmptyHomePreview}
	isHome={routeMetadata.isHome}
	sidebarCollapsed={isSidebarCollapsed}
	nowPlaying={routeMetadata.isNowPlaying}
	compactFullScreen={pathname === '/notifications'}
	hidePlayerAtCompact={pathname === '/albums/create'}
>
	{#snippet sidebar()}
		{#if routeMetadata.isAdmin}
			<SideBar
				title="Administration"
				navigationLabel="Administration navigation"
				activeHref={routeMetadata.activeHref}
				links={adminLinks}
				secondaryLinks={backToAppLinks}
				{theme}
				collapsed={isSidebarCollapsed}
				onToggle={toggleSidebar}
			/>
		{:else}
			<SideBar
				title="Your library"
				navigationLabel="Main navigation"
				activeHref={routeMetadata.activeHref}
				links={appLinks}
				playlists={sidebarPlaylists}
				playlistsPending={routeMetadata.hasAuthenticatedSession && library.isPending}
				footerLink={administrationLink}
				{theme}
				activePlaylistId={routeMetadata.activePlaylistId}
				collapsed={isSidebarCollapsed}
				onToggle={toggleSidebar}
			/>
		{/if}
	{/snippet}

	{#snippet bottomBar()}
		{#if routeMetadata.isAdmin}
			<BottomBar links={adminBottomLinks} navigationLabel="Administration navigation" />
		{:else}
			<BottomBar links={bottomLinks} />
		{/if}
	{/snippet}

	{#snippet topBar()}
		<TopBar
			greeting={routeMetadata.isAdmin ? 'Administration' : profilePresentation.greeting}
			subtitle={routeMetadata.subtitle}
			displayName={profilePresentation.displayName}
			initials={profilePresentation.initials}
			profileHref={routeMetadata.hrefs.profile}
			isAuthenticated={routeMetadata.hasAuthenticatedSession}
			showActions={!routeMetadata.isCreatedSongs}
			showNotifications={routeMetadata.hasAuthenticatedSession && !routeMetadata.isAdmin}
			showSearch={!routeMetadata.isAdmin}
			variant={routeMetadata.isAdmin ? 'admin' : 'default'}
			showSearchOnMobile={routeMetadata.isCreatedSongs}
			bind:searchQuery={searchText}
			onSearch={(query) => {
				void goto(resolveHref(`/search?${new URLSearchParams({ query, theme })}`));
			}}
			{notifications}
			notificationsHref={themeHref('/notifications', theme)}
		/>
	{/snippet}

	{#snippet player()}
		<PlayerBar
			track={currentTrack}
			isAuthenticated={routeMetadata.hasAuthenticatedSession}
			durationSeconds={snapshot?.durationSeconds ?? currentTrack?.durationSeconds ?? 0}
			positionSeconds={snapshot
				? playback.positionSeconds
				: (initialPlayback?.positionSeconds ?? 0)}
			volume={snapshot?.volume ?? initialPlayback?.volume ?? 1}
			isPlaying={snapshot?.isPlaying ?? false}
			isMuted={snapshot?.isMuted ?? false}
			isRepeating={snapshot?.isRepeating ?? false}
			isShuffling={snapshot?.isShuffling ?? false}
			isLiked={isCurrentTrackLiked}
			likePending={isLikePending}
			playbackUnavailable={data.isIllustrative}
			queueUnavailable={!data.user}
			isQueueOpen={playback.isQueueOpen}
			devices={snapshot?.devices ?? []}
			activeDeviceId={snapshot?.activeDeviceId ?? null}
			thisDeviceId={snapshot?.thisDeviceId ?? null}
			nowPlayingHref={themeHref('/now-playing', theme)}
			actions={{
				onPlay: () => commands.togglePlayback(),
				onPrevious: () => commands.moveTrack(-1),
				onNext: () => commands.moveTrack(1),
				onShuffle: () => playback.controller?.setShuffle(!snapshot?.isShuffling),
				onRepeat: () => playback.controller?.setRepeat(!snapshot?.isRepeating),
				onLike: () => {
					if (currentTrack && !data.isIllustrative) {
						void playback.library?.toggleLike(currentTrack.id);
					}
				},
				onTransfer: (deviceId) => {
					void playback.controller?.transferPlayback(deviceId);
				},
				onQueue: () => {
					playback.isQueueOpen = !playback.isQueueOpen;
				},
				onSeek: (seconds) => commands.seek(seconds),
				onVolume: (volume) => playback.controller?.setVolume(volume),
				onMute: () => playback.controller?.setMuted(!snapshot?.isMuted)
			}}
		/>
	{/snippet}

	{@render children()}
</AppShell>

{#if playlistDeletion.target}
	<div data-theme={theme}>
		<PlaylistDeletionConfirmation
			playlistName={playlistDeletion.target.name}
			isBusy={playlistDeletion.isBusy}
			isUncertain={playlistDeletion.isUncertain}
			errorMessage={playlistDeletion.errorMessage}
			onConfirm={() => void playlistDeletion.confirm()}
			onClose={() => playlistDeletion.close()}
		/>
	</div>
{/if}
