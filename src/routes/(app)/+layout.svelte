<script lang="ts">
	import { onMount, setContext } from 'svelte';
	import { page } from '$app/state';
	import { goto, invalidate } from '$app/navigation';
	import Icon from '@iconify/svelte';
	import playIcon from '@iconify-icons/ant-design/caret-right-outlined';
	import PlayNextIcon from '@iconify-svelte/material-symbols/format-list-bulleted-add';
	import QueueIcon from '@iconify-svelte/material-symbols/playlist-play';
	import rightIcon from '@iconify-icons/ant-design/right-outlined';
	import deleteIcon from '@iconify-icons/ant-design/delete-outlined';
	import shareIcon from '@iconify-icons/ant-design/share-alt-outlined';

	import AppShell from '#lib/components/layout/AppShell.svelte';
	import SideBar from '#lib/components/layout/SideBar.svelte';
	import BottomBar from '#lib/components/layout/BottomBar.svelte';
	import TopBar from '#lib/components/layout/TopBar.svelte';
	import PlayerBar from '#lib/components/player/PlayerBar.svelte';
	import NowPlayingQueue from '#lib/components/player/NowPlayingQueue.svelte';
	import PlaylistPicker from '#lib/components/music/PlaylistPicker.svelte';
	import PlaylistDeletionConfirmation from '#lib/components/music/PlaylistDeletionConfirmation.svelte';
	import { deletePlaylist, PlaylistDeletionError } from '#lib/playlists/delete.ts';
	import { removePlaylistSong } from '#lib/playlists/membership.ts';
	import { PLAYBACK_CONTEXT, PlaybackSession } from '#lib/player/session.svelte.ts';
	import type { CatalogTrack } from '#lib/types/music';
	import type { LayoutProps } from '#route-types/(app)';
	import { ROUTE_HEADING_CONTEXT, type RouteHeading } from '#lib/types/layout';
	import {
		homeIcon,
		baselineExploreIcon as compassIcon,
		cloudUploadIcon as uploadIcon,
		createNewFolderIcon as copyPlusIcon,
		baselineLibraryMusicIcon as libraryIcon,
		favoriteOutlineIcon as heartIcon,
		personOutlineIcon as userRoundIcon
	} from '#lib/icons/google-material';

	const CONTEXT_MENU_WIDTH = 240;
	const CONTEXT_MENU_HEIGHT = 250;
	const CONTEXT_MENU_ROW_HEIGHT = 40;
	const CONTEXT_MENU_ROW_GAP = 8;
	const CONTEXT_MENU_VERTICAL_CHROME = 18;
	const CONTEXT_PICKER_WIDTH = 240;
	const CONTEXT_PICKER_HEIGHT = 192;
	const CONTEXT_PLAYLIST_PICKER_TOP = 201;
	const CONTEXT_PLAYLIST_MENU_HEIGHT = 250;
	const CONTEXT_MENU_GAP = 8;
	const CONTEXT_MENU_GUTTER = 8;

	let { data, children }: LayoutProps = $props();
	const playback = new PlaybackSession();
	setContext(PLAYBACK_CONTEXT, playback);
	const routeHeading = $state<RouteHeading>({ subtitle: null });
	setContext(ROUTE_HEADING_CONTEXT, routeHeading);
	onMount(() => {
		const cleanup = playback.mount(data.isIllustrative);
		const initialPlayback = page.data.home?.initialPlayback ?? data.illustrativePlayback;

		if (data.isIllustrative && initialPlayback) {
			playback.controller?.prepareQueue(initialPlayback.tracks, 0, initialPlayback.positionSeconds);
			playback.controller?.setVolume(initialPlayback.volume);
		}

		return cleanup;
	});

	const theme = $derived(page.url.searchParams.get('theme') === 'light' ? 'light' : 'dark');
	const isNoLoginPreview = $derived(
		data.isIllustrative &&
			page.url.pathname === '/' &&
			page.url.searchParams.get('homeState') === 'no-login'
	);
	const isEmptyHomePreview = $derived(
		data.isIllustrative &&
			page.url.pathname === '/' &&
			['empty', 'no-login'].includes(page.url.searchParams.get('homeState') ?? '')
	);
	const isExplore = $derived(page.url.pathname === '/explore');
	const exploreHref = $derived(theme === 'light' ? '/explore?theme=light' : '/explore');
	const isSearch = $derived(page.url.pathname === '/search');
	const isFavorites = $derived(page.url.pathname === '/liked');
	const isMixes = $derived(/^\/mixes(?:\/|$)/.test(page.url.pathname));
	const isUpload = $derived(page.url.pathname === '/upload');
	const isAlbums = $derived(page.url.pathname.startsWith('/albums'));
	const isCreateAlbum = $derived(page.url.pathname === '/albums/create');
	const isProfile = $derived(Boolean(page.data.profile));
	const albumsHref = $derived(theme === 'light' ? '/albums?theme=light' : '/albums');
	const profileHref = $derived(
		isNoLoginPreview
			? '/auth/login?returnTo=%2F'
			: '/user/' + encodeURIComponent(data.user.sub) + (theme === 'light' ? '?theme=light' : '')
	);
	const isMusic = $derived(page.url.pathname === '/music');
	const isCreatedSongs = $derived(Boolean(page.data.createdSongs));
	const isLibrary = $derived(page.url.pathname === '/library');
	const isPlaylist = $derived(page.url.pathname.startsWith('/playlists/'));
	const isNowPlaying = $derived(page.url.pathname === '/now-playing');
	const activePlaylistId = $derived(isPlaylist ? page.params.id : undefined);
	const greeting = $derived.by(() => {
		if (isNoLoginPreview) {
			return 'Descubre tu música';
		}
		if (isProfile) {
			return 'User profile';
		}
		if (isAlbums) {
			return 'Your music, your way';
		}
		if (isCreatedSongs) {
			return 'Created songs';
		}
		if (isExplore || isFavorites || isMixes || isUpload || isMusic || isLibrary || isPlaylist) {
			return 'Your music, your way';
		}
		if (isSearch) {
			return 'Search Musify';
		}
		if (data.isIllustrative) {
			return `Good afternoon, ${displayName}`;
		}

		return `Hello, ${displayName}`;
	});
	const displayName = $derived(
		isNoLoginPreview ? 'Iniciar sesión' : data.user.name || data.user.email
	);
	const initials = $derived(
		isNoLoginPreview
			? '?'
			: displayName
					.trim()
					.split(/\s+/)
					.slice(0, 2)
					.map((part) => part[0] ?? '')
					.join('')
					.toUpperCase()
	);
	const snapshot = $derived(playback.snapshot);
	type ContextMenuItem =
		| {
				kind: 'track';
				track: CatalogTrack;
				playlistId?: string;
				canRemoveFromPlaylist?: boolean;
			}
		| { kind: 'playlist'; id: string; name: string; trackCount: number | null; isOwned: boolean };
	let contextMenuPosition = $state<{ left: number; top: number } | null>(null);
	let contextMenuItem = $state<ContextMenuItem | null>(null);
	let contextMenuSubmenuSide = $state<'left' | 'right'>('right');
	let isContextPlaylistPickerOpen = $state(false);
	let contextPlaylistPickerCloseTimer: ReturnType<typeof setTimeout> | null = null;
	let pendingContextPlaylistId = $state<string | null>(null);
	let pendingContextPlaylistTrackId = $state<string | null>(null);
	let contextMenuMessage = $state('');
	let playlistDeletionTarget = $state<{ id: string; name: string } | null>(null);
	let playlistDeletionBusy = $state(false);
	let playlistDeletionUncertain = $state(false);
	let playlistDeletionErrorMessage = $state('');
	const initialPlayback = $derived(page.data.home?.initialPlayback ?? data.illustrativePlayback);
	const currentTrack = $derived(
		snapshot?.queue[snapshot.currentIndex] ?? initialPlayback?.tracks[0] ?? null
	);
	const upcomingTracks = $derived(
		snapshot?.queue.slice(snapshot.currentIndex + 1) ?? initialPlayback?.tracks.slice(1) ?? []
	);
	const isContextTrackLiked = $derived.by(() => {
		return (
			contextMenuItem?.kind === 'track' &&
			playback.librarySnapshot?.likedTrackIds?.includes(contextMenuItem.track.id) === true
		);
	});
	const homeHref = $derived(theme === 'light' ? '/?theme=light' : '/');
	const musicHref = $derived(theme === 'light' ? '/music?theme=light' : '/music');
	const primaryLinks = $derived([
		{ id: 'home', label: 'Home', href: homeHref, icon: homeIcon },
		{ id: 'explore', label: 'Explore', href: exploreHref, icon: compassIcon },
		{ id: 'music', label: 'Music', href: musicHref, icon: uploadIcon },
		{ id: 'albums', label: 'Albums', href: albumsHref, icon: copyPlusIcon }
	]);
	const favoritesHref = $derived(theme === 'light' ? '/liked?theme=light' : '/liked');
	const libraryHref = $derived(theme === 'light' ? '/library?theme=light' : '/library');
	const libraryLinks = $derived([
		{
			id: 'library',
			label: 'Your library',
			href: libraryHref,
			icon: libraryIcon
		},
		{ id: 'favorites', label: 'Favorites', href: favoritesHref, icon: heartIcon }
	]);
	const activeHref = $derived.by(() => {
		if (isAlbums) {
			return albumsHref;
		}
		if (isPlaylist) {
			return '';
		}
		if (isLibrary || isCreatedSongs || isProfile) {
			return libraryHref;
		}
		if (isUpload || isMusic) {
			return musicHref;
		}
		if (isFavorites) {
			return favoritesHref;
		}
		if (isSearch || isExplore) {
			return exploreHref;
		}

		return homeHref;
	});
	const subtitle = $derived.by(() => {
		if (isNoLoginPreview) {
			return 'Explora música nueva y encuentra tus próximos favoritos.';
		}
		if (isProfile) {
			return 'Discover their playlists, favorites and original music.';
		}
		if (isAlbums) {
			return isCreateAlbum ? 'Shape your new album.' : 'All your albums in one place.';
		}
		if (isExplore) {
			return 'Explore new sounds and find your next favorite song.';
		}
		if (isCreatedSongs) {
			return `All songs published by ${page.data.createdSongs?.creatorName}.`;
		}
		if (isMusic) {
			return 'Organize your songs and keep your music close at hand.';
		}
		if (isLibrary) {
			return 'Your playlists, organized in one place.';
		}
		if (isPlaylist) {
			return 'Enjoy the songs in this playlist.';
		}
		if (isUpload) {
			return routeHeading.subtitle ?? 'Review your files before continuing.';
		}
		if (isFavorites) {
			return 'Your favorite songs, always close at hand.';
		}
		if (isMixes) {
			return 'Enjoy the songs in this mix.';
		}
		if (isSearch) {
			return 'Find songs, albums, playlists and users.';
		}

		return 'Your soundtrack starts here.';
	});
	const bottomLinks = $derived([
		{
			id: 'home',
			label: 'Home',
			href: homeHref,
			icon: homeIcon,
			active: page.url.pathname === '/' || isMixes
		},
		{
			id: 'discover',
			label: 'Discover',
			href: exploreHref,
			icon: compassIcon,
			active: isExplore || isSearch
		},
		{
			id: 'playlists',
			label: 'Playlists',
			href: libraryHref,
			icon: libraryIcon,
			active: isLibrary || isPlaylist || isCreatedSongs || isMusic || isFavorites
		},
		{
			id: 'profile',
			label: 'Profile',
			href: profileHref,
			icon: userRoundIcon,
			active: isProfile
		}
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

	function handleContextMenu(event: MouseEvent) {
		if (!(event.target instanceof Element)) {
			return;
		}

		const target = event.target.closest<HTMLElement>('[data-context-menu-kind]');
		if (!target) {
			return;
		}

		const kind = target.dataset.contextMenuKind;
		if (kind === 'track') {
			const { trackId, trackTitle, trackArtist, trackDuration, trackCover, playbackAvailable } =
				target.dataset;
			if (!trackId || !trackTitle || !trackArtist || !trackDuration) {
				return;
			}

			contextMenuItem = {
				kind: 'track',
				track: {
					id: trackId,
					title: trackTitle,
					artist: trackArtist,
					durationSeconds: Number(trackDuration),
					coverSrc: trackCover || undefined,
					playbackAvailable: playbackAvailable !== 'false'
				},
				playlistId: target.dataset.playlistId || undefined,
				canRemoveFromPlaylist: target.dataset.playlistRemovable === 'true'
			};
		} else if (kind === 'playlist') {
			const { playlistId, playlistName, playlistTrackCount } = target.dataset;
			if (!playlistId || !playlistName) {
				return;
			}

			const parsedTrackCount = Number(playlistTrackCount);
			contextMenuItem = {
				kind: 'playlist',
				id: playlistId,
				name: playlistName,
				trackCount:
					Number.isSafeInteger(parsedTrackCount) && parsedTrackCount >= 0 ? parsedTrackCount : null,
				isOwned: data.playlists.some((playlist) => playlist.id === playlistId)
			};
		} else {
			return;
		}

		event.preventDefault();
		isContextPlaylistPickerOpen = false;
		contextMenuMessage = '';
		const hasPlaylistSubmenu = kind === 'track' && data.playlists.length > 0;
		const requiredWidth = hasPlaylistSubmenu
			? CONTEXT_MENU_WIDTH + CONTEXT_MENU_GAP + CONTEXT_PICKER_WIDTH
			: CONTEXT_MENU_WIDTH;
		const canOpenToRight =
			event.clientX + CONTEXT_MENU_GAP + requiredWidth <= window.innerWidth - CONTEXT_MENU_GUTTER;
		const pickerRows = Math.min(data.playlists.length, 4);
		const pickerHeight = pickerRows * 42 + Math.max(0, pickerRows - 1) * 2 + 18;
		const playlistMenuRows =
			contextMenuItem.kind === 'playlist'
				? (contextMenuItem.trackCount !== null && contextMenuItem.trackCount > 0 ? 3 : 0) +
					1 +
					Number(contextMenuItem.isOwned)
				: 0;
		const trackMenuHeight =
			CONTEXT_MENU_HEIGHT +
			Number(contextMenuItem.kind === 'track' && Boolean(contextMenuItem.playlistId)) *
				(CONTEXT_MENU_ROW_HEIGHT + CONTEXT_MENU_ROW_GAP);
		const menuHeight = hasPlaylistSubmenu
			? Math.max(
					trackMenuHeight,
					Math.min(CONTEXT_PICKER_HEIGHT, pickerHeight) + CONTEXT_PLAYLIST_PICKER_TOP
				)
			: kind === 'playlist'
				? Math.min(
						CONTEXT_PLAYLIST_MENU_HEIGHT,
						playlistMenuRows * CONTEXT_MENU_ROW_HEIGHT +
							Math.max(0, playlistMenuRows - 1) * CONTEXT_MENU_ROW_GAP +
							CONTEXT_MENU_VERTICAL_CHROME
					)
				: trackMenuHeight;
		const canOpenBelow =
			event.clientY + CONTEXT_MENU_GAP + menuHeight <= window.innerHeight - CONTEXT_MENU_GUTTER;
		const desiredLeft = canOpenToRight
			? event.clientX + CONTEXT_MENU_GAP
			: event.clientX - CONTEXT_MENU_GAP - CONTEXT_MENU_WIDTH;
		const desiredTop = canOpenBelow
			? event.clientY + CONTEXT_MENU_GAP
			: event.clientY - CONTEXT_MENU_GAP - menuHeight;
		contextMenuPosition = {
			left: Math.max(
				CONTEXT_MENU_GUTTER,
				Math.min(desiredLeft, window.innerWidth - CONTEXT_MENU_WIDTH - CONTEXT_MENU_GUTTER)
			),
			top: Math.max(
				CONTEXT_MENU_GUTTER,
				Math.min(desiredTop, window.innerHeight - menuHeight - CONTEXT_MENU_GUTTER)
			)
		};
		contextMenuSubmenuSide = canOpenToRight ? 'right' : 'left';
	}

	function closeContextMenu() {
		clearContextPlaylistPickerCloseTimer();
		contextMenuPosition = null;
		contextMenuItem = null;
		isContextPlaylistPickerOpen = false;
	}

	function clearContextPlaylistPickerCloseTimer() {
		if (contextPlaylistPickerCloseTimer !== null) {
			clearTimeout(contextPlaylistPickerCloseTimer);
			contextPlaylistPickerCloseTimer = null;
		}
	}

	function closeContextPlaylistPicker() {
		clearContextPlaylistPickerCloseTimer();
		isContextPlaylistPickerOpen = false;
	}

	function scheduleContextPlaylistPickerClose() {
		clearContextPlaylistPickerCloseTimer();
		if (!isContextPlaylistPickerOpen) return;

		contextPlaylistPickerCloseTimer = setTimeout(() => {
			isContextPlaylistPickerOpen = false;
			contextPlaylistPickerCloseTimer = null;
		}, 120);
	}

	function openContextPlaylistDeletion() {
		const item = contextMenuItem;
		if (item?.kind !== 'playlist') return;

		playlistDeletionBusy = false;
		playlistDeletionUncertain = false;
		playlistDeletionErrorMessage = '';
		playlistDeletionTarget = { id: item.id, name: item.name };
		closeContextMenu();
	}

	async function runContextMenuAction(
		action: 'play' | 'favorite' | 'share' | 'play-next' | 'queue' | 'remove-from-playlist'
	) {
		const item = contextMenuItem;
		closeContextMenu();

		if (!item) {
			return;
		}
		if (item.kind === 'playlist' && (action === 'play-next' || action === 'queue')) {
			void queueContextPlaylist(item, action === 'play-next' ? 'next' : 'end');
			return;
		}

		if (item.kind === 'track') {
			if (
				action === 'remove-from-playlist' &&
				item.playlistId &&
				item.canRemoveFromPlaylist &&
				!data.isIllustrative
			) {
				void removeContextTrackFromPlaylist(item.playlistId, item.track.id, item.track.title);
			} else if (
				action === 'play' &&
				!data.isIllustrative &&
				item.track.playbackAvailable !== false
			) {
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

	async function removeContextTrackFromPlaylist(
		playlistId: string,
		trackId: string,
		trackTitle: string
	) {
		if (data.isIllustrative || pendingContextPlaylistTrackId === trackId) return;

		pendingContextPlaylistTrackId = trackId;
		try {
			await removePlaylistSong({
				request: fetch,
				playlistId,
				trackId,
				signal: new AbortController().signal,
				isIllustrative: data.isIllustrative
			});
			contextMenuMessage = `${trackTitle} was removed from the playlist.`;
			await invalidate('app:playlists');
		} catch (failure) {
			contextMenuMessage =
				failure instanceof Error ? failure.message : 'The song could not be removed from the playlist.';
		} finally {
			pendingContextPlaylistTrackId = null;
		}
	}

	async function queueContextPlaylist(
		item: Extract<ContextMenuItem, { kind: 'playlist' }>,
		placement: 'next' | 'end'
	) {
		closeContextMenu();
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
			playlistDeletionErrorMessage =
				failure instanceof Error ? failure.message : 'The playlist could not be deleted.';
			playlistDeletionBusy = false;
			return;
		}
		playlistDeletionBusy = false;
		playlistDeletionTarget = null;
		if (page.params.id === target.id && page.url.pathname.startsWith('/playlists/')) {
			await goto(theme === 'light' ? '/library?theme=light' : '/library', { invalidateAll: true });
		} else {
			await invalidate('app:playlists');
		}
	}

	function openContextPlaylistPicker() {
		clearContextPlaylistPickerCloseTimer();
		if (data.playlists.length && pendingContextPlaylistId === null) {
			isContextPlaylistPickerOpen = true;
		}
	}

	async function addContextTrackToPlaylist(playlistId: string) {
		const item = contextMenuItem;
		if (item?.kind !== 'track' || data.isIllustrative || pendingContextPlaylistId) {
			return;
		}

		const trackId = item.track.id;
		const playlistName = data.playlists.find((playlist) => playlist.id === playlistId)?.name;
		pendingContextPlaylistId = playlistId;
		contextMenuMessage = '';
		closeContextMenu();

		try {
			const response = await fetch(`/api/playlists/${encodeURIComponent(playlistId)}/tracks`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ trackIds: [trackId] }),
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

	$effect(() => {
		if (!contextMenuPosition) {
			return;
		}

		function closeOnPointerDown(event: PointerEvent) {
			if (event.target instanceof Element && !event.target.closest('.global-context-menu')) {
				closeContextMenu();
			}
		}

		function closeOnKeydown(event: KeyboardEvent) {
			if (event.key === 'Escape') {
				closeContextMenu();
			}
		}

		document.addEventListener('pointerdown', closeOnPointerDown);
		document.addEventListener('keydown', closeOnKeydown);
		window.addEventListener('resize', closeContextMenu);

		return () => {
			document.removeEventListener('pointerdown', closeOnPointerDown);
			document.removeEventListener('keydown', closeOnKeydown);
			window.removeEventListener('resize', closeContextMenu);
		};
	});
</script>

<svelte:window oncontextmenu={handleContextMenu} />

{#snippet queueContent()}
	{#if currentTrack}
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
	{/if}
{/snippet}

<AppShell
	queue={currentTrack ? queueContent : undefined}
	queueOpen={playback.isQueueOpen}
	{theme}
	scrollMode={isNowPlaying ? 'page' : 'regions'}
	hasPlayer={Boolean(currentTrack) && !isEmptyHomePreview}
	isHome={page.url.pathname === '/'}
	nowPlaying={isNowPlaying}
>
	{#snippet sidebar()}
		<SideBar
			{activeHref}
			{primaryLinks}
			{libraryLinks}
			playlists={data.playlists}
			{theme}
			{activePlaylistId}
		/>
	{/snippet}

	{#snippet bottomBar()}
		<BottomBar links={bottomLinks} />
	{/snippet}

	{#snippet topBar()}
		<TopBar
			{greeting}
			{subtitle}
			{displayName}
			{initials}
			{profileHref}
			searchAction="/search"
			searchPending={false}
			profilePending={false}
			showActions={!isCreatedSongs}
			showSearchOnMobile={isCreatedSongs}
			searchQuery={page.url.searchParams.get('query') ?? ''}
			onSearch={(query) => {
				void goto(`/search?${new URLSearchParams({ query, theme })}`);
			}}
			pendingActions
			onNotifications={() => {}}
		/>
	{/snippet}

	{#snippet player()}
		<PlayerBar
			track={currentTrack}
			durationSeconds={snapshot?.durationSeconds ?? currentTrack?.durationSeconds ?? 0}
			positionSeconds={snapshot?.positionSeconds ?? initialPlayback?.positionSeconds ?? 0}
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
			nowPlayingHref={theme === 'light' ? '/now-playing?theme=light' : '/now-playing'}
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
				onDevice: () => {},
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

{#if contextMenuPosition && contextMenuItem}
	<div
		class="global-context-menu"
		class:submenu-left={contextMenuSubmenuSide === 'left'}
		tabindex="-1"
		onpointerenter={clearContextPlaylistPickerCloseTimer}
		onpointerleave={scheduleContextPlaylistPickerClose}
		data-theme={theme}
		role="menu"
		aria-label={contextMenuItem.kind === 'track'
			? `Actions for ${contextMenuItem.track.title}`
			: `Actions for ${contextMenuItem.name}`}
		style:left="{contextMenuPosition.left}px"
		style:top="{contextMenuPosition.top}px"
	>
		{#if contextMenuItem.kind === 'track'}
			<button
				class="menu-action"
				role="menuitem"
				type="button"
				disabled={data.isIllustrative || contextMenuItem.track.playbackAvailable === false}
				onpointerenter={closeContextPlaylistPicker}
				onfocus={closeContextPlaylistPicker}
				onclick={() => runContextMenuAction('play')}
			>
				<Icon icon={playIcon} width="18" height="18" aria-hidden="true" />
				<span>Play now</span>
			</button>
			<button
				class="menu-action"
				role="menuitem"
				type="button"
				disabled={data.isIllustrative || contextMenuItem.track.playbackAvailable === false}
				onpointerenter={closeContextPlaylistPicker}
				onfocus={closeContextPlaylistPicker}
				onclick={() => runContextMenuAction('play-next')}
			>
				<PlayNextIcon width="18" height="18" aria-hidden="true" />
				<span>Play next</span>
			</button>
			<button
				class="menu-action"
				role="menuitem"
				type="button"
				disabled={data.isIllustrative || contextMenuItem.track.playbackAvailable === false}
				onpointerenter={closeContextPlaylistPicker}
				onfocus={closeContextPlaylistPicker}
				onclick={() => runContextMenuAction('queue')}
			>
				<QueueIcon width="18" height="18" aria-hidden="true" />
				<span>Add to queue</span>
			</button>
			<button
				class="menu-action"
				role="menuitem"
				type="button"
				disabled={data.isIllustrative || !playback.librarySnapshot?.likedTrackIds}
				onpointerenter={closeContextPlaylistPicker}
				onfocus={closeContextPlaylistPicker}
				onclick={() => runContextMenuAction('favorite')}
			>
				<Icon icon={heartIcon} width="18" height="18" aria-hidden="true" />
				<span>{isFavorites || isContextTrackLiked ? 'Remove from favorites' : 'Add to favorites'}</span>
			</button>
			<button
				class="menu-action"
				role="menuitem"
				type="button"
				aria-haspopup="menu"
				aria-expanded={isContextPlaylistPickerOpen}
				disabled={data.playlists.length === 0 || pendingContextPlaylistId !== null}
				onpointerenter={openContextPlaylistPicker}
				onfocus={openContextPlaylistPicker}
				onclick={openContextPlaylistPicker}
			>
				<span>Add song to a playlist</span>
				<Icon icon={rightIcon} width="16" height="16" aria-hidden="true" />
			</button>
			{#if contextMenuItem.playlistId}
				<button
					class="menu-action"
					role="menuitem"
					type="button"
					disabled={data.isIllustrative || !contextMenuItem.canRemoveFromPlaylist || pendingContextPlaylistTrackId === contextMenuItem.track.id}
					onclick={() => runContextMenuAction('remove-from-playlist')}
				>
					<Icon icon={deleteIcon} width="18" height="18" aria-hidden="true" />
					<span>Remove from playlist</span>
				</button>
			{/if}
		{:else}
			{#if contextMenuItem.trackCount !== null && contextMenuItem.trackCount > 0}
				<button
					class="menu-action"
					role="menuitem"
					type="button"
					disabled={data.isIllustrative || playback.librarySnapshot?.pendingPlaylistId !== null}
					onclick={() => runContextMenuAction('play')}
				>
					<Icon icon={playIcon} width="18" height="18" aria-hidden="true" />
					<span>Play playlist</span>
				</button>
				<button
					class="menu-action"
					role="menuitem"
					type="button"
					disabled={data.isIllustrative || playback.librarySnapshot?.pendingPlaylistId !== null}
					onclick={() => runContextMenuAction('play-next')}
				>
					<PlayNextIcon width="18" height="18" aria-hidden="true" />
					<span>Play next</span>
				</button>
				<button
					class="menu-action"
					role="menuitem"
					type="button"
					disabled={data.isIllustrative || playback.librarySnapshot?.pendingPlaylistId !== null}
					onclick={() => runContextMenuAction('queue')}
				>
					<QueueIcon width="18" height="18" aria-hidden="true" />
					<span>Add to queue</span>
				</button>
			{/if}
			<button
				class="menu-action"
				role="menuitem"
				type="button"
				onclick={() => runContextMenuAction('share')}
			>
				<Icon icon={shareIcon} width="18" height="18" aria-hidden="true" />
				<span>Share playlist</span>
			</button>
			{#if contextMenuItem.isOwned}
				<button
					class="menu-action"
					role="menuitem"
					type="button"
					disabled={data.isIllustrative}
					onclick={openContextPlaylistDeletion}
				>
					<Icon icon={deleteIcon} width="18" height="18" aria-hidden="true" />
					<span>Delete playlist</span>
				</button>
			{/if}
		{/if}
		{#if contextMenuItem.kind === 'track' && isContextPlaylistPickerOpen}
			<PlaylistPicker
				playlists={data.playlists}
				isIllustrative={data.isIllustrative}
				pendingPlaylistId={pendingContextPlaylistId}
				pickerTop={CONTEXT_PLAYLIST_PICKER_TOP}
				onPointerEnter={clearContextPlaylistPickerCloseTimer}
				onPointerLeave={scheduleContextPlaylistPickerClose}
				onSelect={addContextTrackToPlaylist}
			/>
		{/if}
	</div>
{/if}

<span class="visually-hidden" aria-live="polite">{contextMenuMessage}</span>

{#if playlistDeletionTarget}
	<div data-theme={theme}>
		<PlaylistDeletionConfirmation
			playlistName={playlistDeletionTarget.name}
			isBusy={playlistDeletionBusy}
			isUncertain={playlistDeletionUncertain}
			errorMessage={playlistDeletionErrorMessage}
			onConfirm={confirmContextPlaylistDeletion}
			onClose={() => {
				if (!playlistDeletionBusy) playlistDeletionTarget = null;
			}}
		/>
	</div>
{/if}

<style>
	.global-context-menu {
		position: fixed;
		z-index: 10000;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		width: 240px;
		padding: var(--musify-spacing-extra-small);
		font-family: var(--musify-font-family-dm-sans), sans-serif;
		border: 1px solid var(--musify-color-border-subtle);
		border-radius: var(--musify-radius-medium);
		background-color: var(--musify-color-bg-dropdown);
		box-shadow: 0 8px 17px rgb(0 0 0 / 18%);
	}
	.global-context-menu.submenu-left :global(.picker) {
		left: auto;
		right: calc(100% + 8px);
	}
	.menu-action {
		box-sizing: border-box;
		display: flex;
		flex: 0 0 40px;
		align-items: center;
		gap: var(--musify-spacing-small);
		width: 100%;
		padding: 0 var(--musify-spacing-small);
		border: 0;
		border-radius: var(--musify-radius-small);
		background: transparent;
		color: var(--musify-color-text-primary);
		font: inherit;
		font-size: var(--musify-font-size-small);
		font-weight: 400;
		line-height: var(--musify-line-height-large);
		text-align: left;
		cursor: pointer;
	}
	.menu-action + .menu-action {
		margin-top: var(--musify-spacing-extra-small);
	}
	.menu-action:not(:disabled):hover,
	.menu-action:not(:disabled):focus-visible,
	.menu-action[aria-expanded='true'] {
		background: var(--musify-color-bg-raised);
		outline: none;
	}
	.menu-action :global(svg) {
		flex: 0 0 18px;
		color: var(--musify-color-icon-secondary);
	}
	.menu-action[aria-haspopup='menu'] :global(svg:last-child) {
		flex: 0 0 16px;
		margin-left: auto;
	}
	.menu-action:disabled {
		cursor: not-allowed;
		opacity: 0.4;
	}
	.visually-hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
		white-space: nowrap;
		clip-path: inset(50%);
	}
</style>
