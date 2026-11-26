import { resolveTheme, themeHref } from '#lib/theme/navigation';

export type ProfilePresentation = {
	displayName: string;
	greeting: string;
	initials: string;
};

const SIGNED_OUT_GREETING = 'Te damos la bienvenida a Musify';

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

export type AppRouteInput = {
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

export type AdminSection = 'overview' | 'songs' | 'playlists' | 'albums' | 'users' | 'activity-log';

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

export type AppRouteMetadata = {
	theme: 'dark' | 'light';
	hasAuthenticatedSession: boolean;
	isNoLoginPreview: boolean;
	isEmptyHomePreview: boolean;
	isHome: boolean;
	isExplore: boolean;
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
		explore: string;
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
		discover: boolean;
		playlists: boolean;
		profile: boolean;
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
	const isExplore = pathname === '/explore';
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
		explore: themeHref('/explore', theme),
		music: themeHref('/music', theme),
		albums: themeHref('/albums', theme),
		favorites: themeHref('/liked', theme),
		library: themeHref('/library', theme),
		profile: hasAuthenticatedSession
			? themeHref(`/user/${encodeURIComponent(input.userId ?? '')}`, theme)
			: '/auth/login?returnTo=%2F',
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
	} else if (isProfile || isCreatedSongs || isPlaylist) {
		activeHref = '';
	} else if (isAlbums) {
		activeHref = hrefs.albums;
	} else if (isLibrary) {
		activeHref = hrefs.library;
	} else if (isUpload || isMusic) {
		activeHref = hrefs.music;
	} else if (isFavorites) {
		activeHref = hrefs.favorites;
	} else if (isSearch || isExplore) {
		activeHref = hrefs.explore;
	}

	let subtitle = 'Your soundtrack starts here.';
	if (isAdmin) {
		subtitle = 'Community catalog';
	} else if (isNoLoginPreview) {
		subtitle = 'Explora música nueva y encuentra tus próximos favoritos.';
	} else if (isProfile) {
		subtitle = 'Discover their playlists, favorites and original music.';
	} else if (isAlbums) {
		subtitle = isCreateAlbum ? 'Shape your new album.' : 'All your albums in one place.';
	} else if (isExplore) {
		subtitle = 'Explore new sounds and find your next favorite song.';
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
		isExplore,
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
			discover: isExplore || isSearch,
			playlists: isLibrary || isPlaylist || isCreatedSongs || isMusic || isFavorites,
			profile: isProfile,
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
