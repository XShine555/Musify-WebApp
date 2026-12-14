import { describe, expect, it } from 'vitest';

import {
	loginHref,
	resolveAdminBottomLinks,
	resolveAdminLinks,
	resolveAdministrationLink,
	resolveAppLinks,
	resolveAppRouteMetadata,
	resolveBottomLinks,
	resolveProfilePresentation
} from '#lib/layout/navigation';

function resolveRoute(
	pathname: string,
	options: Partial<Parameters<typeof resolveAppRouteMetadata>[0]> = {}
) {
	return resolveAppRouteMetadata({
		url: new URL(`${pathname}?theme=light`, 'https://musify.test'),
		hasUser: true,
		userId: 'user 123',
		isIllustrative: false,
		hasProfile: false,
		hasCreatedSongs: false,
		uploadSubtitle: null,
		...options
	});
}

describe('application route metadata', () => {
	it.each([
		['home', '/', '/?theme=light', 'Your soundtrack starts here.'],
		['search', '/search', '', 'Find songs, albums, playlists and users.'],
		['favorites', '/liked', '/liked?theme=light', 'Your favorite songs, always close at hand.'],
		['library', '/library', '/library?theme=light', 'Your playlists, organized in one place.'],
		[
			'music',
			'/music',
			'/music?theme=light',
			'Organize your songs and keep your music close at hand.'
		],
		['upload', '/upload', '/music?theme=light', 'Review your files before continuing.'],
		['albums', '/albums', '/albums?theme=light', 'All your albums in one place.'],
		['album creation', '/albums/create', '/albums?theme=light', 'Shape your new album.'],
		['mix detail', '/mixes/mix-1', '/?theme=light', 'Enjoy the songs in this mix.'],
		['playlist detail', '/playlists/playlist-1', '', 'Enjoy the songs in this playlist.']
	])('maps %s to its current navigation and heading', (_label, path, activeHref, subtitle) => {
		const route = resolveRoute(path, {
			playlistId: path === '/playlists/playlist-1' ? 'playlist-1' : undefined
		});

		expect(route.activeHref).toBe(activeHref);
		expect(route.subtitle).toBe(subtitle);
	});

	it('keeps contextual bottom navigation active on detail and profile routes', () => {
		const playlist = resolveRoute('/playlists/playlist-1', { playlistId: 'playlist-1' });
		const mix = resolveRoute('/mixes/mix-1');
		const createdSongs = resolveRoute('/user/owner/songs', {
			hasCreatedSongs: true,
			createdSongsCreatorName: 'Ari Vale'
		});

		expect(playlist.activePlaylistId).toBe('playlist-1');
		expect(playlist.bottomNavigation.playlists).toBe(true);
		expect(mix.bottomNavigation.home).toBe(true);
		expect(createdSongs.bottomNavigation.playlists).toBe(true);
		expect(createdSongs.subtitle).toBe('All songs published by Ari Vale.');
		expect(resolveRoute('/user/owner/songs', { hasCreatedSongs: true }).subtitle).toBe(
			'Songs published by this user.'
		);
		expect(
			resolveRoute('/user/owner/songs', {
				hasCreatedSongs: true,
				createdSongsCreatorName: '   '
			}).subtitle
		).toBe('Songs published by this user.');
	});

	it('uses the upload heading context and keeps login preview behavior', () => {
		const upload = resolveRoute('/upload', { uploadSubtitle: 'Select a file to continue.' });
		const loginPreview = resolveRoute('/', {
			hasUser: false,
			userId: null,
			isIllustrative: true,
			url: new URL('https://musify.test/?homeState=no-login&theme=light')
		});

		expect(upload.subtitle).toBe('Select a file to continue.');
		expect(loginPreview.isNoLoginPreview).toBe(true);
		expect(loginPreview.isEmptyHomePreview).toBe(true);
		expect(loginPreview.hasAuthenticatedSession).toBe(false);
		expect(loginPreview.hrefs.profile).toBe('/auth/login?returnTo=%2F');
	});

	it('treats illustrative data without a user as signed out on every route', () => {
		const signedOutHome = resolveRoute('/', { hasUser: false, userId: null, isIllustrative: true });
		const signedOutLibrary = resolveRoute('/library', {
			hasUser: false,
			userId: null,
			isIllustrative: true
		});

		expect(signedOutHome.isNoLoginPreview).toBe(true);
		expect(signedOutHome.isEmptyHomePreview).toBe(true);
		expect(signedOutLibrary.isNoLoginPreview).toBe(true);
		expect(signedOutLibrary.isEmptyHomePreview).toBe(false);
		expect(signedOutLibrary.hasAuthenticatedSession).toBe(false);
		expect(signedOutLibrary.hrefs.profile).toBe('/auth/login?returnTo=%2F');
	});

	it.each([
		['overview', '/admin', 'overview', '/admin?theme=light'],
		['songs', '/admin/songs', 'songs', '/admin/songs?theme=light'],
		['playlists', '/admin/playlists', 'playlists', '/admin/playlists?theme=light'],
		['albums', '/admin/albums', 'albums', '/admin/albums?theme=light'],
		['users', '/admin/users', 'users', '/admin/users?theme=light'],
		['activity log', '/admin/activity-log', 'activity-log', '/admin/activity-log?theme=light']
	])('maps the admin %s page to its own sidebar entry', (_label, path, section, activeHref) => {
		const route = resolveRoute(path, { isIllustrative: true });

		expect(route.isAdmin).toBe(true);
		expect(route.adminSection).toBe(section);
		expect(route.activeHref).toBe(activeHref);
		expect(route.subtitle).toBe('Community catalog');
		expect(route.bottomNavigation.more).toBe(true);
	});

	it('marks only the matching admin bottom bar entry as active', () => {
		expect(resolveRoute('/admin/songs').adminBottomNavigation).toEqual({
			overview: false,
			songs: true,
			playlists: false
		});
		expect(resolveRoute('/admin').adminBottomNavigation.overview).toBe(true);
		expect(resolveRoute('/admin/users').adminBottomNavigation).toEqual({
			overview: false,
			songs: false,
			playlists: false
		});
	});

	it('does not treat unknown or look-alike paths as admin pages', () => {
		for (const path of ['/admin/unknown', '/admin/songs/extra', '/administrator', '/music']) {
			const route = resolveRoute(path);

			expect(route.isAdmin).toBe(false);
			expect(route.adminSection).toBeNull();
			expect(route.bottomNavigation.more).toBe(false);
		}
	});

	it('keeps the authenticated profile destination encoded and theme-aware', () => {
		const route = resolveRoute('/library', { userId: 'owner/with space' });

		expect(route.hrefs.profile).toBe('/user/owner%2Fwith%20space?theme=light');
		expect(route.hasAuthenticatedSession).toBe(true);
	});

	it('uses a trimmed profile name or email for the signed-in greeting', () => {
		expect(
			resolveProfilePresentation({ name: '  Sign in  ', email: 'person@example.test' }, true)
		).toEqual({
			displayName: 'Sign in',
			greeting: 'Hello, Sign in',
			initials: 'SI'
		});
		expect(
			resolveProfilePresentation({ name: '  ', email: ' person@example.test ' }, true).greeting
		).toBe('Hello, person@example.test');
		expect(
			resolveProfilePresentation({ name: 'Taylor Vale', email: 'taylor@example.test' }, false)
		).toEqual({
			displayName: 'Sign in',
			greeting: 'Discover your music',
			initials: '?'
		});
		expect(resolveProfilePresentation(null, false).greeting).toBe('Discover your music');
	});
});

describe('navigation links', () => {
	const ids = (links: readonly { id: string }[]) => links.map((link) => link.id);

	it('offers signed-out visitors only the pages that need no account', () => {
		const route = resolveRoute('/', { hasUser: false, userId: null });

		expect(ids(resolveAppLinks(route))).toEqual(['home']);
		expect(ids(resolveBottomLinks({ route, isAdministrator: true }))).toEqual(['home']);
		expect(resolveAdministrationLink({ route, isAdministrator: true })).toBeUndefined();
	});

	it('offers signed-in users their library pages and themed hrefs', () => {
		const route = resolveRoute('/library');

		expect(resolveAppLinks(route).map((link) => [link.id, link.href])).toEqual([
			['home', '/?theme=light'],
			['favorites', '/liked?theme=light'],
			['music', '/music?theme=light'],
			['albums', '/albums?theme=light'],
			['library', '/library?theme=light']
		]);
		expect(ids(resolveBottomLinks({ route, isAdministrator: false }))).toEqual([
			'home',
			'playlists'
		]);
		expect(resolveAdministrationLink({ route, isAdministrator: false })).toBeUndefined();
	});

	it('adds the administration entries for administrators', () => {
		const route = resolveRoute('/admin/songs');

		expect(resolveAdministrationLink({ route, isAdministrator: true })?.href).toBe(
			'/admin?theme=light'
		);
		expect(ids(resolveBottomLinks({ route, isAdministrator: true }))).toEqual([
			'home',
			'playlists',
			'more'
		]);
		expect(ids(resolveAdminLinks(route))).toEqual([
			'admin-overview',
			'admin-songs',
			'admin-playlists',
			'admin-albums',
			'admin-users',
			'admin-activity-log'
		]);
		expect(
			resolveAdminBottomLinks(route).map((link) => [link.id, link.active, link.unavailableReason])
		).toEqual([
			['admin-overview', false, undefined],
			['admin-songs', true, undefined],
			['admin-playlists', false, undefined],
			['admin-more', undefined, 'The administration More menu is not designed yet.']
		]);
	});

	it('encodes the return path in the login link', () => {
		expect(loginHref('/search?query=a b')).toBe('/auth/login?returnTo=%2Fsearch%3Fquery%3Da%20b');
	});
});
