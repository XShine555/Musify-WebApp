<script lang="ts">
	import { setContext, untrack } from 'svelte';
	import { navigating, page } from '$app/state';
	import { goto, invalidate } from '$app/navigation';
	import homeIcon from '@iconify-icons/material-symbols/home-rounded';
	import uploadIcon from '@iconify-icons/material-symbols/cloud-upload-rounded';
	import musicNoteIcon from '@iconify-icons/material-symbols/music-note-rounded';
	import playlistsIcon from '@iconify-icons/material-symbols/queue-music-rounded';
	import adminIcon from '@iconify-icons/material-symbols/admin-panel-settings-rounded';
	import groupIcon from '@iconify-icons/material-symbols/group-rounded';
	import historyIcon from '@iconify-icons/material-symbols/history-rounded';
	import backIcon from '@iconify-icons/material-symbols/arrow-back-rounded';
	import albumIcon from '@iconify-icons/material-symbols/album-rounded';
	import dashboardIcon from '@iconify-icons/material-symbols/dashboard-rounded';
	import libraryIcon from '@iconify-icons/material-symbols/library-music-rounded';
	import heartIcon from '@iconify-icons/material-symbols/favorite-rounded';
	import bookIcon from '@iconify-icons/material-symbols/menu-book-rounded';
	import moreIcon from '@iconify-icons/material-symbols/format-list-bulleted-rounded';

	import AppShell from '#lib/components/layout/AppShell.svelte';
	import SideBar from '#lib/components/layout/SideBar.svelte';
	import BottomBar from '#lib/components/layout/BottomBar.svelte';
	import TopBar from '#lib/components/layout/TopBar.svelte';
	import PlayerBar from '#lib/components/player/PlayerBar.svelte';
	import NowPlayingQueue from '#lib/components/player/NowPlayingQueue.svelte';
	import MusicContextMenu from '#lib/components/collections/MusicContextMenu.svelte';
	import PlaylistDeletionConfirmation from '#lib/components/playlists/PlaylistDeletionConfirmation.svelte';
	import { NOTIFICATIONS_CONTEXT, NotificationCenter } from '#lib/notifications/center.svelte.ts';
	import { deletePlaylist, PlaylistDeletionError } from '#lib/playlists/delete.ts';
	import { PlaylistRemovalError, removePlaylistSong } from '#lib/playlists/membership.ts';
	import {
		PLAYLIST_MUTATION_CONTEXT,
		PlaylistMutationCoordinator,
		createPlaylistMutationState
	} from '#lib/playlists/mutations.svelte.ts';
	import { PreviewPlaybackController } from '#lib/player/preview-playback-controller';
	import { PLAYBACK_CONTEXT, PlaybackSession } from '#lib/player/session.svelte.ts';
	import { resolveAppRouteMetadata, resolveProfilePresentation } from '#lib/layout/navigation.ts';
	import { SIDEBAR_COLLAPSED_VALUE, SIDEBAR_COOKIE } from '#lib/data/sidebar';
	import { themeHref } from '#lib/theme/navigation';
	import type { LayoutProps } from '#route-types/(app)';
	import { ROUTE_HEADING_CONTEXT, type RouteHeading } from '#lib/types/layout';
	import type { CatalogTrack } from '#lib/types/music';
	import type { MusicContextMenuAction, MusicContextMenuItem } from '#lib/types/music-interaction';
	import { resolveHref } from '#lib/utils/resolve-href.ts';
	const NAVIGATION_LOADING_DELAY_MS = 300;
	// The API has no push delivery yet, so the unread badge is polled.
	const NOTIFICATION_POLL_MS = 30_000;

	let { data, children }: LayoutProps = $props();
	let isNavigationSlow = $state(false);
	const playback = new PlaybackSession();
	const playlistMutationState = $state(createPlaylistMutationState());
	const playlistMutations = new PlaylistMutationCoordinator(playlistMutationState);
	setContext(PLAYBACK_CONTEXT, playback);
	setContext(PLAYLIST_MUTATION_CONTEXT, playlistMutations);
	const notifications = new NotificationCenter({
		request: (input, init) => fetch(input, init),
		onPlaylistJoined: () => invalidate('app:playlists')
	});
	setContext(NOTIFICATIONS_CONTEXT, notifications);
	const routeHeading = $state<RouteHeading>({ subtitle: null });
	setContext(ROUTE_HEADING_CONTEXT, routeHeading);
	const playbackIdentity = $derived(
		data.isIllustrative ? 'illustrative' : (data.user?.sub ?? 'anonymous')
	);
	$effect(() => {
		if (!navigating.to) {
			isNavigationSlow = false;

			return;
		}

		const timer = setTimeout(() => {
			isNavigationSlow = true;
		}, NAVIGATION_LOADING_DELAY_MS);

		return () => clearTimeout(timer);
	});
	$effect(() => {
		const identity = playbackIdentity;
		const isIllustrative = identity === 'illustrative';

		return untrack(() => {
			const initialPlayback = data.illustrativePlayback;
			const cleanup = playback.mount(
				isIllustrative,
				initialPlayback?.volume ?? 1,
				identity !== 'anonymous' && !isIllustrative
			);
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

	const routeMetadata = $derived(
		resolveAppRouteMetadata({
			url: page.url,
			hasUser: Boolean(data.user),
			userId: data.user?.sub ?? null,
			isIllustrative: data.isIllustrative,
			hasProfile: Boolean(page.data.profile),
			hasCreatedSongs: Boolean(page.data.createdSongs),
			createdSongsCreatorName: page.data.createdSongs?.creatorName,
			uploadSubtitle: routeHeading.subtitle,
			playlistId: page.params.id
		})
	);
	const theme = $derived(routeMetadata.theme);
	const hasAuthenticatedSession = $derived(routeMetadata.hasAuthenticatedSession);
	const isEmptyHomePreview = $derived(routeMetadata.isEmptyHomePreview);
	const isFavorites = $derived(routeMetadata.isFavorites);
	const isCreatedSongs = $derived(routeMetadata.isCreatedSongs);
	const isNowPlaying = $derived(routeMetadata.isNowPlaying);
	const isAdmin = $derived(routeMetadata.isAdmin);
	const activePlaylistId = $derived(routeMetadata.activePlaylistId);
	const profilePresentation = $derived(
		resolveProfilePresentation(data.user, hasAuthenticatedSession)
	);
	const displayName = $derived(profilePresentation.displayName);
	const greeting = $derived(profilePresentation.greeting);
	const initials = $derived(profilePresentation.initials);
	const snapshot = $derived(playback.snapshot);
	let pendingContextPlaylistId = $state<string | null>(null);
	let pendingContextPlaylistTrackId = $state<string | null>(null);
	let contextMenuMessage = $state('');
	let playlistDeletionTarget = $state<{ id: string; name: string } | null>(null);
	let playlistDeletionBusy = $state(false);
	let playlistDeletionUncertain = $state(false);
	let playlistDeletionErrorMessage = $state('');
	const initialPlayback = $derived(page.data.home?.initialPlayback ?? data.illustrativePlayback);
	const currentTrack = $derived(snapshot?.currentTrack ?? initialPlayback?.tracks[0] ?? null);
	const upcomingTracks = $derived(
		snapshot?.queue.slice(snapshot.currentIndex + 1) ?? initialPlayback?.tracks.slice(1) ?? []
	);
	const homeHref = $derived(routeMetadata.hrefs.home);
	const musicHref = $derived(routeMetadata.hrefs.music);
	const albumsHref = $derived(routeMetadata.hrefs.albums);
	const favoritesHref = $derived(routeMetadata.hrefs.favorites);
	const libraryHref = $derived(routeMetadata.hrefs.library);
	const profileHref = $derived(routeMetadata.hrefs.profile);
	// Signed-out visitors only get the pages that do not require an account.
	const appLinks = $derived([
		{
			id: 'home',
			label: 'Home',
			href: homeHref,
			icon: homeIcon
		},
		...(hasAuthenticatedSession
			? [
					{
						id: 'favorites',
						label: 'Favorites',
						href: favoritesHref,
						icon: heartIcon
					},
					{
						id: 'music',
						label: 'Your songs',
						href: musicHref,
						icon: musicNoteIcon
					},
					{
						id: 'albums',
						label: 'Albums',
						href: albumsHref,
						icon: albumIcon
					},
					{
						id: 'library',
						label: 'Playlists',
						href: libraryHref,
						icon: playlistsIcon
					}
				]
			: [])
	]);
	const activeHref = $derived(routeMetadata.activeHref);
	const subtitle = $derived(routeMetadata.subtitle);
	const adminHrefs = $derived(routeMetadata.hrefs.admin);
	const hasAdminArea = $derived(data.isAdministrator && hasAuthenticatedSession);
	const sidebarPlaylists = $derived(hasAuthenticatedSession ? data.playlists : []);
	const administrationLink = $derived(
		hasAdminArea
			? {
					id: 'administration',
					label: 'Administration',
					href: adminHrefs.overview,
					icon: adminIcon
				}
			: undefined
	);
	const adminLinks = $derived([
		{
			id: 'admin-overview',
			label: 'Overview',
			href: adminHrefs.overview,
			icon: dashboardIcon
		},
		{
			id: 'admin-songs',
			label: 'Songs',
			href: adminHrefs.songs,
			icon: musicNoteIcon
		},
		{
			id: 'admin-playlists',
			label: 'Playlists',
			href: adminHrefs.playlists,
			icon: playlistsIcon
		},
		{
			id: 'admin-albums',
			label: 'Albums',
			href: adminHrefs.albums,
			icon: albumIcon
		},
		{
			id: 'admin-users',
			label: 'Users',
			href: adminHrefs.users,
			icon: groupIcon
		},
		{
			id: 'admin-activity-log',
			label: 'Activity log',
			href: adminHrefs['activity-log'],
			icon: historyIcon
		}
	]);
	const backToAppLinks = $derived([
		{
			id: 'back-to-app',
			label: 'Back to app',
			href: homeHref,
			icon: backIcon
		}
	]);
	let isSidebarCollapsed = $derived(data.isSidebarCollapsed);

	function toggleSidebar() {
		isSidebarCollapsed = !isSidebarCollapsed;
		const value = isSidebarCollapsed ? SIDEBAR_COLLAPSED_VALUE : 'expanded';
		document.cookie = `${SIDEBAR_COOKIE}=${value}; path=/; max-age=31536000; SameSite=Lax`;
	}

	const adminBottomLinks = $derived([
		{
			id: 'admin-overview',
			label: 'Overview',
			href: adminHrefs.overview,
			icon: dashboardIcon,
			active: routeMetadata.adminBottomNavigation.overview
		},
		{
			id: 'admin-songs',
			label: 'Songs',
			href: adminHrefs.songs,
			icon: uploadIcon,
			active: routeMetadata.adminBottomNavigation.songs
		},
		{
			id: 'admin-playlists',
			label: 'Playlists',
			href: adminHrefs.playlists,
			icon: bookIcon,
			active: routeMetadata.adminBottomNavigation.playlists
		},
		{
			id: 'admin-more',
			label: 'More',
			href: adminHrefs.overview,
			icon: moreIcon,
			unavailableReason: 'The administration More menu is not designed yet.'
		}
	]);
	const bottomLinks = $derived([
		{
			id: 'home',
			label: 'Home',
			href: homeHref,
			icon: homeIcon,
			active: routeMetadata.bottomNavigation.home
		},
		...(hasAuthenticatedSession
			? [
					{
						id: 'playlists',
						label: 'Playlists',
						href: libraryHref,
						icon: bookIcon,
						active: routeMetadata.bottomNavigation.playlists
					}
				]
			: []),
		...(hasAdminArea
			? [
					{
						id: 'more',
						label: 'More',
						href: adminHrefs.overview,
						icon: moreIcon,
						active: routeMetadata.bottomNavigation.more
					}
				]
			: [])
	]);

	function togglePlayback() {
		if (snapshot?.isPlaying) {
			playback.controller?.pause();
		} else {
			void playback.controller?.resume();
		}
	}

	function moveTrack(offset: number) {
		playback.library?.cancelPlaylist();
		if (data.isIllustrative && snapshot?.queue.length) {
			const index =
				(snapshot.currentIndex + offset + snapshot.queue.length) % snapshot.queue.length;
			playback.controller?.prepareQueue(snapshot.queue, index);

			return;
		}

		if (offset > 0) {
			void playback.controller?.next();
		} else {
			void playback.controller?.previous();
		}
	}

	function seek(seconds: number) {
		if (data.isIllustrative && snapshot) {
			playback.controller?.prepareQueue(snapshot.queue, snapshot.currentIndex, seconds);
		} else {
			playback.controller?.seek(seconds);
		}
	}

	function runContextMenuAction(item: MusicContextMenuItem, action: MusicContextMenuAction) {
		if (!data.user && !data.isIllustrative && action !== 'play') {
			window.location.assign(
				'/auth/login?returnTo=' + encodeURIComponent(page.url.pathname + page.url.search)
			);

			return;
		}

		if (item.kind === 'playlist' && (action === 'play-next' || action === 'queue')) {
			void queueContextPlaylist(item, action === 'play-next' ? 'next' : 'end');

			return;
		}

		if (item.kind === 'track' && item.queueEntryId && !data.isIllustrative) {
			const entryId = item.queueEntryId;
			const entries = snapshot?.entryIds ?? [];
			if (action === 'play') {
				void playback.controller?.select(entries.indexOf(entryId));

				return;
			}

			if (action === 'play-next') {
				const nextEntryId = entries[(snapshot?.currentIndex ?? -1) + 1];
				if (nextEntryId) {
					playback.controller?.moveEntry(entryId, nextEntryId);
				}

				return;
			}

			if (action === 'queue') {
				playback.controller?.moveEntry(entryId, null);

				return;
			}

			if (action === 'remove-from-queue') {
				playback.controller?.removeEntry(entryId);

				return;
			}
		}

		if (item.kind === 'track') {
			if (action === 'play' && !data.isIllustrative && item.track.playbackAvailable !== false) {
				void playback.controller?.playQueue([item.track]);
			} else if (
				action === 'play-next' &&
				!data.isIllustrative &&
				item.track.playbackAvailable !== false
			) {
				playback.controller?.playNext([item.track]);
			} else if (
				action === 'queue' &&
				!data.isIllustrative &&
				item.track.playbackAvailable !== false
			) {
				playback.controller?.addToQueue([item.track]);
			} else if (action === 'favorite' && !data.isIllustrative) {
				void playback.library?.toggleLike(item.track.id);
			} else if (
				action === 'remove-from-playlist' &&
				item.playlistId &&
				item.canRemoveFromPlaylist &&
				!data.isIllustrative
			) {
				void removeContextTrackFromPlaylist(item.playlistId, item.track);
			}

			return;
		}

		if (item.kind === 'mix') {
			if (data.isIllustrative || item.tracks.length === 0) {
				return;
			}

			if (action === 'play') {
				playback.library?.cancelPlaylist();
				void playback.controller?.playQueue(item.tracks);
			} else if (action === 'play-next') {
				playback.controller?.playNext(item.tracks);
			} else if (action === 'queue') {
				playback.controller?.addToQueue(item.tracks);
			}

			return;
		}

		if (
			action === 'play' &&
			!data.isIllustrative &&
			item.trackCount !== null &&
			item.trackCount > 0
		) {
			void playback.library?.playPlaylist(item.id);
		}
	}

	function openContextPlaylistDeletion(target: { id: string; name: string }) {
		const status = playlistMutations.status('delete', target.id);
		playlistDeletionBusy = status === 'pending';
		playlistDeletionUncertain = status === 'uncertain';
		playlistDeletionErrorMessage = playlistDeletionUncertain
			? 'The deletion result is uncertain. Refresh the page before trying again.'
			: '';
		playlistDeletionTarget = target;
	}

	async function removeContextTrackFromPlaylist(playlistId: string, track: CatalogTrack) {
		if (data.isIllustrative || !playlistMutations.begin('remove', playlistId, track.id)) {
			return;
		}

		pendingContextPlaylistTrackId = track.id;
		try {
			await removePlaylistSong({
				request: fetch,
				playlistId,
				trackId: track.id,
				signal: new AbortController().signal,
				isIllustrative: data.isIllustrative
			});
			playlistMutations.complete('remove', playlistId, track.id);
			contextMenuMessage = `${track.title} was removed from the playlist.`;
			await invalidate('app:playlists');
		} catch (failure) {
			if (failure instanceof PlaylistRemovalError && failure.isUncertain) {
				playlistMutations.markUncertain('remove', playlistId, track.id);
			} else {
				playlistMutations.complete('remove', playlistId, track.id);
			}

			contextMenuMessage =
				failure instanceof Error
					? failure.message
					: 'The song could not be removed from the playlist.';
		} finally {
			pendingContextPlaylistTrackId = null;
		}
	}

	async function queueContextPlaylist(
		item: Extract<MusicContextMenuItem, { kind: 'playlist' }>,
		placement: 'next' | 'end'
	) {
		if (data.isIllustrative) {
			return;
		}

		const added = await playback.library?.queuePlaylist(item.id, placement);
		if (added) {
			contextMenuMessage =
				placement === 'next'
					? `Added ${item.name} to play next.`
					: `Added ${item.name} to the queue.`;
		} else if (playback.librarySnapshot?.error === 'empty-playlist') {
			contextMenuMessage = `${item.name} has no songs to queue.`;
		} else {
			contextMenuMessage = `Could not add ${item.name} to the queue. Try again.`;
		}
	}

	async function confirmContextPlaylistDeletion() {
		const target = playlistDeletionTarget;
		if (!target || playlistDeletionBusy || playlistDeletionUncertain || data.isIllustrative) {
			return;
		}

		if (!playlistMutations.begin('delete', target.id)) {
			const status = playlistMutations.status('delete', target.id);
			playlistDeletionBusy = status === 'pending';
			playlistDeletionUncertain = status === 'uncertain';

			return;
		}

		playlistDeletionBusy = true;
		playlistDeletionErrorMessage = '';
		const controller = new AbortController();
		try {
			await deletePlaylist({
				request: fetch,
				playlistId: target.id,
				signal: controller.signal,
				isIllustrative: data.isIllustrative
			});
		} catch (failure) {
			playlistDeletionUncertain = failure instanceof PlaylistDeletionError && failure.isUncertain;
			if (playlistDeletionUncertain) {
				playlistMutations.markUncertain('delete', target.id);
			} else {
				playlistMutations.complete('delete', target.id);
			}

			playlistDeletionErrorMessage =
				failure instanceof Error ? failure.message : 'The playlist could not be deleted.';
			playlistDeletionBusy = false;

			return;
		}

		playlistMutations.complete('delete', target.id);
		playlistDeletionBusy = false;
		playlistDeletionTarget = null;
		if (page.params.id === target.id && page.url.pathname.startsWith('/playlists/')) {
			await goto(resolveHref(themeHref('/library', theme)), { invalidateAll: true });
		} else {
			await invalidate('app:playlists');
		}
	}

	async function addContextTrackToPlaylist(playlistId: string, track: CatalogTrack) {
		if (data.isIllustrative || pendingContextPlaylistId) {
			return;
		}

		const playlistName = data.playlists.find((playlist) => playlist.id === playlistId)?.name;
		pendingContextPlaylistId = playlistId;
		contextMenuMessage = '';

		try {
			const response = await fetch(`/api/playlists/${encodeURIComponent(playlistId)}/tracks`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ trackIds: [track.id] }),
				cache: 'no-store'
			});

			if (!response.ok) {
				throw new Error('The song could not be added to the playlist.');
			}

			contextMenuMessage = `Added to ${playlistName ?? 'playlist'}.`;
			await invalidate('app:playlists');
		} catch {
			contextMenuMessage = 'Could not add the song to the playlist. Try again.';
		} finally {
			pendingContextPlaylistId = null;
		}
	}
</script>

{#snippet queueContent()}
	{#if currentTrack}
		<NowPlayingQueue
			{currentTrack}
			tracks={upcomingTracks}
			entryIds={snapshot?.entryIds.slice(snapshot.currentIndex + 1) ?? []}
			isIllustrative={data.isIllustrative}
			nowPlayingHref={themeHref('/now-playing', theme)}
			onClear={() => playback.controller?.clearUpcoming()}
			onMove={({ entryId, beforeEntryId }) =>
				playback.controller?.moveEntry(entryId, beforeEntryId)}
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
	{/if}
{/snippet}

<MusicContextMenu
	playlists={data.playlists}
	mixes={page.data.home?.mixes ?? []}
	{playlistMutations}
	{playback}
	{theme}
	isIllustrative={data.isIllustrative}
	{isFavorites}
	pendingPlaylistId={pendingContextPlaylistId}
	pendingTrackId={pendingContextPlaylistTrackId}
	bind:message={contextMenuMessage}
	onAction={runContextMenuAction}
	onAddTrack={addContextTrackToPlaylist}
	onDeletePlaylist={openContextPlaylistDeletion}
	onRemoveTrack={removeContextTrackFromPlaylist}
/>

<AppShell
	queue={currentTrack && data.user ? queueContent : undefined}
	queueOpen={playback.isQueueOpen}
	{theme}
	scrollMode={isNowPlaying ? 'page' : 'regions'}
	hasPlayer={Boolean(currentTrack) && !isEmptyHomePreview}
	isHome={page.url.pathname === '/'}
	sidebarCollapsed={isSidebarCollapsed}
	nowPlaying={isNowPlaying}
	isLoading={isNavigationSlow}
	compactFullScreen={page.url.pathname === '/notifications'}
>
	{#snippet sidebar()}
		{#if isAdmin}
			<SideBar
				title="Administration"
				navigationLabel="Administration navigation"
				{activeHref}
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
				{activeHref}
				links={appLinks}
				playlists={sidebarPlaylists}
				footerLink={administrationLink}
				{theme}
				{activePlaylistId}
				collapsed={isSidebarCollapsed}
				onToggle={toggleSidebar}
			/>
		{/if}
	{/snippet}

	{#snippet bottomBar()}
		{#if isAdmin}
			<BottomBar links={adminBottomLinks} navigationLabel="Administration navigation" />
		{:else}
			<BottomBar links={bottomLinks} />
		{/if}
	{/snippet}

	{#snippet topBar()}
		<TopBar
			greeting={isAdmin ? 'Administration' : greeting}
			{subtitle}
			{displayName}
			{initials}
			{profileHref}
			isAuthenticated={hasAuthenticatedSession}
			searchAction="/search"
			searchPending={false}
			profilePending={false}
			showActions={!isCreatedSongs}
			showNotifications={hasAuthenticatedSession && !isAdmin}
			showSearch={!isAdmin}
			variant={isAdmin ? 'admin' : 'default'}
			showSearchOnMobile={isCreatedSongs}
			searchQuery={page.url.searchParams.get('query') ?? ''}
			onSearch={(query) => {
				void goto(resolveHref(`/search?${new URLSearchParams({ query, theme })}`));
			}}
			pendingActions
			{notifications}
			notificationsHref={themeHref('/notifications', theme)}
		/>
	{/snippet}

	{#snippet player()}
		<PlayerBar
			track={currentTrack}
			isAuthenticated={hasAuthenticatedSession}
			durationSeconds={snapshot?.durationSeconds ?? currentTrack?.durationSeconds ?? 0}
			positionSeconds={snapshot
				? playback.positionSeconds
				: (initialPlayback?.positionSeconds ?? 0)}
			volume={snapshot?.volume ?? initialPlayback?.volume ?? 1}
			isPlaying={snapshot?.isPlaying ?? false}
			isMuted={snapshot?.isMuted ?? false}
			isRepeating={snapshot?.isRepeating ?? false}
			isShuffling={snapshot?.isShuffling ?? false}
			isLiked={Boolean(
				currentTrack && playback.librarySnapshot?.likedTrackIds?.includes(currentTrack.id)
			)}
			likePending={data.isIllustrative ||
				!playback.librarySnapshot?.likedTrackIds ||
				Boolean(playback.librarySnapshot?.pendingLikeId)}
			pendingActions
			playbackUnavailable={data.isIllustrative}
			queueUnavailable={!data.user}
			isQueueOpen={playback.isQueueOpen}
			devices={snapshot?.devices ?? []}
			activeDeviceId={snapshot?.activeDeviceId ?? null}
			thisDeviceId={snapshot?.thisDeviceId ?? null}
			nowPlayingHref={themeHref('/now-playing', theme)}
			actions={{
				onPlay: togglePlayback,
				onPrevious: () => moveTrack(-1),
				onNext: () => moveTrack(1),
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
				onSeek: seek,
				onVolume: (volume) => playback.controller?.setVolume(volume),
				onMute: () => playback.controller?.setMuted(!snapshot?.isMuted)
			}}
		/>
	{/snippet}

	{@render children()}
</AppShell>

{#if playlistDeletionTarget}
	<div data-theme={theme}>
		<PlaylistDeletionConfirmation
			playlistName={playlistDeletionTarget.name}
			isBusy={playlistDeletionBusy}
			isUncertain={playlistDeletionUncertain}
			errorMessage={playlistDeletionErrorMessage}
			onConfirm={confirmContextPlaylistDeletion}
			onClose={() => {
				if (!playlistDeletionBusy) {
					playlistDeletionTarget = null;
				}
			}}
		/>
	</div>
{/if}
