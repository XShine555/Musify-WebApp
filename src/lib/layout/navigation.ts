import type { IconifyIcon } from '@iconify/svelte';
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
import heartIcon from '@iconify-icons/material-symbols/favorite-rounded';
import bookIcon from '@iconify-icons/material-symbols/menu-book-rounded';
import moreIcon from '@iconify-icons/material-symbols/format-list-bulleted-rounded';

import { resolveTheme, themeHref } from '#lib/theme/navigation';

const LOGIN_PATH = '/auth/login';

/** Unresolved login path that returns to `returnTo` once signed in. Resolve it before navigating. */
export function loginHref(returnTo: string): string {
	return `${LOGIN_PATH}?returnTo=${encodeURIComponent(returnTo)}`;
}

export function isLoginHref(href: string): boolean {
	return href.startsWith(LOGIN_PATH);
}

type ProfilePresentation = {
	displayName: string;
	greeting: string;
	initials: string;
};

const SIGNED_OUT_GREETING = 'Discover your music';

function resolveGreeting(profileName: string, isAuthenticated: boolean): string {
	if (!isAuthenticated) {
		return SIGNED_OUT_GREETING;
	}

	return profileName ? `Hello, ${profileName}` : '';
}

export function resolveProfilePresentation(
	user: { name: string; email: string } | null,
	isAuthenticated: boolean
): ProfilePresentation {
	const profileName = user?.name.trim() || user?.email.trim() || '';
	const displayName = isAuthenticated ? profileName || 'Sign in' : 'Sign in';
	const initials = isAuthenticated
		? displayName
				.trim()
				.split(/\s+/)
				.slice(0, 2)
				.map((part) => part[0] ?? '')
				.join('')
				.toUpperCase()
		: '?';

	return {
		displayName,
		greeting: resolveGreeting(profileName, isAuthenticated),
		initials
	};
}

type AppRouteInput = {
	url: {
		pathname: string;
		searchParams: { get(name: string): string | null };
	};
	hasUser: boolean;
	userId: string | null;
	isIllustrative: boolean;
	hasProfile: boolean;
	hasCreatedSongs: boolean;
	createdSongsCreatorName?: string;
	uploadSubtitle: string | null;
	playlistId?: string;
};

type AdminSection = 'overview' | 'songs' | 'playlists' | 'albums' | 'users' | 'activity-log';

const ADMIN_SUBSECTIONS: readonly Exclude<AdminSection, 'overview'>[] = [
	'songs',
	'playlists',
	'albums',
	'users',
	'activity-log'
];
const ADMIN_SUBSECTION_PATTERN = /^\/admin\/([^/]+)$/;

function resolveAdminSection(pathname: string): AdminSection | null {
	if (pathname === '/admin') {
		return 'overview';
	}

	const segment = ADMIN_SUBSECTION_PATTERN.exec(pathname)?.[1];

	return ADMIN_SUBSECTIONS.find((section) => section === segment) ?? null;
}

type AppRouteMetadata = {
	theme: 'dark' | 'light';
	hasAuthenticatedSession: boolean;
	isNoLoginPreview: boolean;
	isEmptyHomePreview: boolean;
	isHome: boolean;
	isSearch: boolean;
	isFavorites: boolean;
	isMixes: boolean;
	isUpload: boolean;
	isAlbums: boolean;
	isProfile: boolean;
	isCreatedSongs: boolean;
	isMusic: boolean;
	isLibrary: boolean;
	isPlaylist: boolean;
	isNowPlaying: boolean;
	isAdmin: boolean;
	adminSection: AdminSection | null;
	activePlaylistId?: string;
	hrefs: {
		home: string;
		music: string;
		albums: string;
		favorites: string;
		library: string;
		profile: string;
		admin: Record<AdminSection, string>;
	};
	activeHref: string;
	bottomNavigation: {
		home: boolean;
		playlists: boolean;
		more: boolean;
	};
	adminBottomNavigation: {
		overview: boolean;
		songs: boolean;
		playlists: boolean;
	};
	subtitle: string;
};

export function resolveAppRouteMetadata(input: AppRouteInput): AppRouteMetadata {
	const { url } = input;
	const { pathname } = url;
	const theme = resolveTheme(url);
	const isHome = pathname === '/';
	const isSearch = pathname === '/search';
	const isFavorites = pathname === '/liked';
	const isMixes = /^\/mixes(?:\/|$)/.test(pathname);
	const isUpload = pathname === '/upload';
	const isAlbums = pathname.startsWith('/albums');
	const isCreateAlbum = pathname === '/albums/create';
	const isProfile = input.hasProfile;
	const isCreatedSongs = input.hasCreatedSongs;
	const isMusic = pathname === '/music';
	const isLibrary = pathname === '/library';
	const isPlaylist = pathname.startsWith('/playlists/');
	const isNowPlaying = pathname === '/now-playing';
	const adminSection = resolveAdminSection(pathname);
	const isAdmin = adminSection !== null;
	const isNoLoginPreview =
		!input.hasUser ||
		(input.isIllustrative && isHome && url.searchParams.get('homeState') === 'no-login');
	const hasAuthenticatedSession = input.hasUser && !isNoLoginPreview;
	const isEmptyHomePreview =
		input.isIllustrative &&
		isHome &&
		(!input.hasUser || ['empty', 'no-login'].includes(url.searchParams.get('homeState') ?? ''));
	const hrefs = {
		home: themeHref('/', theme),
		music: themeHref('/music', theme),
		albums: themeHref('/albums', theme),
		favorites: themeHref('/liked', theme),
		library: themeHref('/library', theme),
		profile: hasAuthenticatedSession
			? themeHref(`/user/${encodeURIComponent(input.userId ?? '')}`, theme)
			: loginHref('/'),
		admin: {
			overview: themeHref('/admin', theme),
			songs: themeHref('/admin/songs', theme),
			playlists: themeHref('/admin/playlists', theme),
			albums: themeHref('/admin/albums', theme),
			users: themeHref('/admin/users', theme),
			'activity-log': themeHref('/admin/activity-log', theme)
		}
	};

	let activeHref = hrefs.home;
	if (adminSection) {
		activeHref = hrefs.admin[adminSection];
	} else if (
		isProfile ||
		isCreatedSongs ||
		isSearch ||
		isPlaylist ||
		pathname === '/notifications'
	) {
		// An open playlist is marked on its own sidebar entry, not on the Playlists link.
		activeHref = '';
	} else if (isAlbums) {
		activeHref = hrefs.albums;
	} else if (isLibrary) {
		activeHref = hrefs.library;
	} else if (isUpload || isMusic) {
		activeHref = hrefs.music;
	} else if (isFavorites) {
		activeHref = hrefs.favorites;
	}

	let subtitle = 'Your soundtrack starts here.';
	if (isAdmin) {
		subtitle = 'Community catalog';
	} else if (isNoLoginPreview) {
		subtitle = 'Explore new music and find your next favorites.';
	} else if (isProfile) {
		subtitle = 'Discover their playlists, favorites and original music.';
	} else if (isAlbums) {
		subtitle = isCreateAlbum ? 'Shape your new album.' : 'All your albums in one place.';
	} else if (isCreatedSongs) {
		const creatorName = input.createdSongsCreatorName?.trim();
		subtitle = creatorName
			? `All songs published by ${creatorName}.`
			: 'Songs published by this user.';
	} else if (isMusic) {
		subtitle = 'Organize your songs and keep your music close at hand.';
	} else if (isLibrary) {
		subtitle = 'Your playlists, organized in one place.';
	} else if (isPlaylist) {
		subtitle = 'Enjoy the songs in this playlist.';
	} else if (isUpload) {
		subtitle = input.uploadSubtitle ?? 'Review your files before continuing.';
	} else if (isFavorites) {
		subtitle = 'Your favorite songs, always close at hand.';
	} else if (isMixes) {
		subtitle = 'Enjoy the songs in this mix.';
	} else if (isSearch) {
		subtitle = 'Find songs, albums, playlists and users.';
	}

	return {
		theme,
		hasAuthenticatedSession,
		isNoLoginPreview,
		isEmptyHomePreview,
		isHome,
		isSearch,
		isFavorites,
		isMixes,
		isUpload,
		isAlbums,
		isProfile,
		isCreatedSongs,
		isMusic,
		isLibrary,
		isPlaylist,
		isNowPlaying,
		isAdmin,
		adminSection,
		activePlaylistId: isPlaylist ? input.playlistId : undefined,
		hrefs,
		activeHref,
		bottomNavigation: {
			home: isHome || isMixes,
			playlists: isLibrary || isPlaylist || isCreatedSongs || isMusic || isFavorites,
			more: isAdmin
		},
		adminBottomNavigation: {
			overview: adminSection === 'overview',
			songs: adminSection === 'songs',
			playlists: adminSection === 'playlists'
		},
		subtitle
	};
}

export type NavigationLink = {
	id: string;
	label: string;
	href: string;
	icon: IconifyIcon;
};

export type BottomNavigationLink = NavigationLink & {
	active?: boolean;
	unavailableReason?: string;
};

/** Signed-out visitors only get the pages that do not require an account. */
export function resolveAppLinks(route: AppRouteMetadata): NavigationLink[] {
	const links: NavigationLink[] = [
		{ id: 'home', label: 'Home', href: route.hrefs.home, icon: homeIcon }
	];

	if (route.hasAuthenticatedSession) {
		links.push(
			{ id: 'favorites', label: 'Favorites', href: route.hrefs.favorites, icon: heartIcon },
			{ id: 'music', label: 'Your songs', href: route.hrefs.music, icon: musicNoteIcon },
			{ id: 'albums', label: 'Albums', href: route.hrefs.albums, icon: albumIcon },
			{ id: 'library', label: 'Playlists', href: route.hrefs.library, icon: playlistsIcon }
		);
	}

	return links;
}

export function resolveAdministrationLink(options: {
	route: AppRouteMetadata;
	isAdministrator: boolean;
}): NavigationLink | undefined {
	const { route, isAdministrator } = options;

	if (!isAdministrator || !route.hasAuthenticatedSession) {
		return undefined;
	}

	return {
		id: 'administration',
		label: 'Administration',
		href: route.hrefs.admin.overview,
		icon: adminIcon
	};
}

export function resolveAdminLinks(route: AppRouteMetadata): NavigationLink[] {
	const { admin } = route.hrefs;

	return [
		{ id: 'admin-overview', label: 'Overview', href: admin.overview, icon: dashboardIcon },
		{ id: 'admin-songs', label: 'Songs', href: admin.songs, icon: musicNoteIcon },
		{ id: 'admin-playlists', label: 'Playlists', href: admin.playlists, icon: playlistsIcon },
		{ id: 'admin-albums', label: 'Albums', href: admin.albums, icon: albumIcon },
		{ id: 'admin-users', label: 'Users', href: admin.users, icon: groupIcon },
		{
			id: 'admin-activity-log',
			label: 'Activity log',
			href: admin['activity-log'],
			icon: historyIcon
		}
	];
}

export function resolveBackToAppLinks(route: AppRouteMetadata): NavigationLink[] {
	return [{ id: 'back-to-app', label: 'Back to app', href: route.hrefs.home, icon: backIcon }];
}

export function resolveAdminBottomLinks(route: AppRouteMetadata): BottomNavigationLink[] {
	const { admin } = route.hrefs;
	const { adminBottomNavigation } = route;

	return [
		{
			id: 'admin-overview',
			label: 'Overview',
			href: admin.overview,
			icon: dashboardIcon,
			active: adminBottomNavigation.overview
		},
		{
			id: 'admin-songs',
			label: 'Songs',
			href: admin.songs,
			icon: uploadIcon,
			active: adminBottomNavigation.songs
		},
		{
			id: 'admin-playlists',
			label: 'Playlists',
			href: admin.playlists,
			icon: bookIcon,
			active: adminBottomNavigation.playlists
		},
		{
			id: 'admin-more',
			label: 'More',
			href: admin.overview,
			icon: moreIcon,
			unavailableReason: 'The administration More menu is not designed yet.'
		}
	];
}

export function resolveBottomLinks(options: {
	route: AppRouteMetadata;
	isAdministrator: boolean;
}): BottomNavigationLink[] {
	const { route, isAdministrator } = options;
	const { bottomNavigation } = route;
	const links: BottomNavigationLink[] = [
		{
			id: 'home',
			label: 'Home',
			href: route.hrefs.home,
			icon: homeIcon,
			active: bottomNavigation.home
		}
	];

	if (route.hasAuthenticatedSession) {
		links.push({
			id: 'playlists',
			label: 'Playlists',
			href: route.hrefs.library,
			icon: bookIcon,
			active: bottomNavigation.playlists
		});
	}

	if (isAdministrator && route.hasAuthenticatedSession) {
		links.push({
			id: 'more',
			label: 'More',
			href: route.hrefs.admin.overview,
			icon: moreIcon,
			active: bottomNavigation.more
		});
	}

	return links;
}
