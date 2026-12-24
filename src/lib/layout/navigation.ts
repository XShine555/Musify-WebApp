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

import { toInitials } from '#lib/data/initials';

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
	const initials = isAuthenticated ? toInitials(displayName) : '?';

	return {
		displayName,
		greeting: resolveGreeting(profileName, isAuthenticated),
		initials
	};
}

export type NavigationLink = {
	id: string;
	label: string;
	href: string;
	icon: IconifyIcon;
};

export type BottomNavigationLink = NavigationLink & { active: boolean };

const HOME_LINK: NavigationLink = { id: 'home', label: 'Home', href: '/', icon: homeIcon };

const LIBRARY_LINKS: readonly NavigationLink[] = [
	{ id: 'favorites', label: 'Favorites', href: '/liked', icon: heartIcon },
	{ id: 'music', label: 'Your songs', href: '/music', icon: musicNoteIcon },
	{ id: 'albums', label: 'Albums', href: '/albums', icon: albumIcon },
	{ id: 'library', label: 'Playlists', href: '/library', icon: playlistsIcon }
];

export const ADMINISTRATION_LINK: NavigationLink = {
	id: 'administration',
	label: 'Administration',
	href: '/admin',
	icon: adminIcon
};

export const ADMIN_LINKS: readonly NavigationLink[] = [
	{ id: 'admin-overview', label: 'Overview', href: '/admin', icon: dashboardIcon },
	{ id: 'admin-songs', label: 'Songs', href: '/admin/songs', icon: musicNoteIcon },
	{ id: 'admin-playlists', label: 'Playlists', href: '/admin/playlists', icon: playlistsIcon },
	{ id: 'admin-albums', label: 'Albums', href: '/admin/albums', icon: albumIcon },
	{ id: 'admin-users', label: 'Users', href: '/admin/users', icon: groupIcon },
	{
		id: 'admin-activity-log',
		label: 'Activity log',
		href: '/admin/activity-log',
		icon: historyIcon
	}
];

export const BACK_TO_APP_LINKS: readonly NavigationLink[] = [
	{ id: 'back-to-app', label: 'Back to app', href: '/', icon: backIcon }
];

type RouteDescription = {
	/** The sidebar link marked as current, by its address. A playlist marks its own entry instead. */
	activeHref: string | null;
	/** The bottom bar entry marked as current. The administration area has its own bar. */
	activeBottomLink: 'home' | 'playlists' | null;
	subtitle: string;
};

const HOME_SUBTITLE = 'Your soundtrack starts here.';
const SIGNED_OUT_SUBTITLE = 'Explore new music and find your next favorites.';
const ADMIN_SUBTITLE = 'Community catalog';

/** What the shell shows around each page, by its route id. A test keeps it in step with the pages. */
export const ROUTE_DESCRIPTIONS: Record<string, RouteDescription> = {
	'/(app)': { activeHref: '/', activeBottomLink: 'home', subtitle: HOME_SUBTITLE },
	'/(app)/albums': {
		activeHref: '/albums',
		activeBottomLink: null,
		subtitle: 'All your albums in one place.'
	},
	'/(app)/albums/[id]': {
		activeHref: '/albums',
		activeBottomLink: null,
		subtitle: 'All your albums in one place.'
	},
	'/(app)/albums/[id]/edit': {
		activeHref: '/albums',
		activeBottomLink: null,
		subtitle: 'Shape your album.'
	},
	'/(app)/albums/create': {
		activeHref: '/albums',
		activeBottomLink: null,
		subtitle: 'Shape your new album.'
	},
	'/(app)/library': {
		activeHref: '/library',
		activeBottomLink: 'playlists',
		subtitle: 'Your playlists, organized in one place.'
	},
	'/(app)/liked': {
		activeHref: '/liked',
		activeBottomLink: 'playlists',
		subtitle: 'Your favorite songs, always close at hand.'
	},
	'/(app)/mixes': {
		activeHref: '/',
		activeBottomLink: 'home',
		subtitle: 'Enjoy the songs in this mix.'
	},
	'/(app)/mixes/[id]': {
		activeHref: '/',
		activeBottomLink: 'home',
		subtitle: 'Enjoy the songs in this mix.'
	},
	'/(app)/music': {
		activeHref: '/music',
		activeBottomLink: 'playlists',
		subtitle: 'Organize your songs and keep your music close at hand.'
	},
	'/(app)/notifications': {
		activeHref: null,
		activeBottomLink: null,
		subtitle: HOME_SUBTITLE
	},
	'/(app)/now-playing': {
		activeHref: '/',
		activeBottomLink: null,
		subtitle: HOME_SUBTITLE
	},
	'/(app)/playlists/[id]': {
		activeHref: null,
		activeBottomLink: 'playlists',
		subtitle: 'Enjoy the songs in this playlist.'
	},
	'/(app)/search': {
		activeHref: null,
		activeBottomLink: null,
		subtitle: 'Find songs, albums, playlists and users.'
	},
	'/(app)/upload': {
		activeHref: '/music',
		activeBottomLink: null,
		subtitle: 'Review your files before continuing.'
	},
	'/(app)/user/[id]': {
		activeHref: null,
		activeBottomLink: null,
		subtitle: 'Discover their playlists, favorites and original music.'
	},
	'/(app)/user/[id]/songs': {
		activeHref: null,
		activeBottomLink: 'playlists',
		subtitle: 'Songs published by this user.'
	},
	...Object.fromEntries(
		ADMIN_LINKS.map(({ href }) => [
			`/(app)${href}`,
			{ activeHref: href, activeBottomLink: null, subtitle: ADMIN_SUBTITLE }
		])
	)
};

export function isAdminRoute(routeId: string | null): boolean {
	return ADMIN_LINKS.some(({ href }) => routeId === `/(app)${href}`);
}

/** An address outside the table, such as an unknown page, looks like Home. */
export function describeRoute(options: {
	routeId: string | null;
	isSignedIn: boolean;
	/** The user whose songs are listed, once they have loaded. */
	creatorName?: string;
}): RouteDescription {
	const { routeId, isSignedIn, creatorName } = options;
	const route = ROUTE_DESCRIPTIONS[routeId ?? ''] ?? ROUTE_DESCRIPTIONS['/(app)'];

	if (!isSignedIn && !isAdminRoute(routeId)) {
		return { ...route, subtitle: SIGNED_OUT_SUBTITLE };
	}

	return creatorName?.trim()
		? { ...route, subtitle: `All songs published by ${creatorName.trim()}.` }
		: route;
}

/** Signed-out visitors only get the pages that do not require an account. */
export function resolveAppLinks({ isSignedIn }: { isSignedIn: boolean }): NavigationLink[] {
	return isSignedIn ? [HOME_LINK, ...LIBRARY_LINKS] : [HOME_LINK];
}

export function resolveProfileHref(userId: string | null): string {
	return userId === null ? loginHref('/') : `/user/${encodeURIComponent(userId)}`;
}

export function resolveBottomLinks(options: {
	activeBottomLink: RouteDescription['activeBottomLink'];
	isSignedIn: boolean;
	isAdministrator: boolean;
}): BottomNavigationLink[] {
	const { activeBottomLink, isSignedIn, isAdministrator } = options;
	const links: BottomNavigationLink[] = [{ ...HOME_LINK, active: activeBottomLink === 'home' }];

	if (isSignedIn) {
		links.push({
			id: 'playlists',
			label: 'Playlists',
			href: '/library',
			icon: bookIcon,
			active: activeBottomLink === 'playlists'
		});
	}

	if (isSignedIn && isAdministrator) {
		links.push({ id: 'admin', label: 'Admin', href: '/admin', icon: adminIcon, active: false });
	}

	return links;
}

export function resolveAdminBottomLinks(activeHref: string | null): BottomNavigationLink[] {
	const links: NavigationLink[] = [
		{ id: 'admin-overview', label: 'Overview', href: '/admin', icon: dashboardIcon },
		{ id: 'admin-songs', label: 'Songs', href: '/admin/songs', icon: uploadIcon },
		{ id: 'admin-playlists', label: 'Playlists', href: '/admin/playlists', icon: bookIcon },
		{ id: 'admin-albums', label: 'Albums', href: '/admin/albums', icon: albumIcon },
		{ id: 'admin-users', label: 'Users', href: '/admin/users', icon: groupIcon },
		{ id: 'admin-back', label: 'Go back', href: '/', icon: backIcon }
	];

	return links.map((link) => ({ ...link, active: link.href === activeHref }));
}
