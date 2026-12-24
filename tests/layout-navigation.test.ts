import { readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

import {
	describeRoute,
	isAdminRoute,
	loginHref,
	resolveAdminBottomLinks,
	resolveAppLinks,
	resolveBottomLinks,
	resolveProfileHref,
	resolveProfilePresentation,
	ROUTE_DESCRIPTIONS
} from '#lib/layout/navigation';

const APP_ROUTES_DIRECTORY = path.resolve('src/routes/(app)');

/** The route ids of the pages inside the app shell. */
function listPageRouteIds(): string[] {
	return readdirSync(APP_ROUTES_DIRECTORY, { recursive: true, withFileTypes: true })
		.filter((entry) => entry.isFile() && entry.name === '+page.svelte')
		.map((entry) => {
			const directory = path.relative(APP_ROUTES_DIRECTORY, entry.parentPath);

			return ['/(app)', ...directory.split(path.sep).filter(Boolean)].join('/');
		})
		.sort();
}

describe('Route descriptions', () => {
	it('describes every page inside the app shell and nothing else', () => {
		expect(Object.keys(ROUTE_DESCRIPTIONS).sort()).toEqual(listPageRouteIds());
	});

	it.each([
		['/(app)/upload', '/music', null],
		['/(app)/mixes/[id]', '/', 'home'],
		['/(app)/liked', '/liked', 'playlists'],
		// An open playlist is marked on its own sidebar entry, not on the Playlists link.
		['/(app)/playlists/[id]', null, 'playlists'],
		['/(app)/user/[id]/songs', null, 'playlists']
	])('marks the current links of %s', (routeId, activeHref, activeBottomLink) => {
		expect(describeRoute({ routeId, isSignedIn: true })).toMatchObject({
			activeHref,
			activeBottomLink
		});
	});

	it('names the creator of the listed songs once it is known', () => {
		const routeId = '/(app)/user/[id]/songs';

		expect(describeRoute({ routeId, isSignedIn: true, creatorName: ' Ari Vale ' }).subtitle).toBe(
			'All songs published by Ari Vale.'
		);
		expect(describeRoute({ routeId, isSignedIn: true, creatorName: '  ' }).subtitle).toBe(
			'Songs published by this user.'
		);
	});

	it('invites signed-out visitors to explore on every page', () => {
		expect(describeRoute({ routeId: '/(app)/search', isSignedIn: false }).subtitle).toBe(
			'Explore new music and find your next favorites.'
		);
	});

	it('falls back to Home for an address without a page', () => {
		expect(describeRoute({ routeId: null, isSignedIn: true })).toEqual(
			ROUTE_DESCRIPTIONS['/(app)']
		);
	});

	it('recognizes only the administration pages', () => {
		expect(isAdminRoute('/(app)/admin/songs')).toBe(true);
		expect(isAdminRoute('/(app)/music')).toBe(false);
		expect(isAdminRoute(null)).toBe(false);
	});
});

describe('Navigation links', () => {
	const ids = (links: readonly { id: string }[]) => links.map((link) => link.id);

	it('offers signed-out visitors only the pages that need no account', () => {
		expect(ids(resolveAppLinks({ isSignedIn: false }))).toEqual(['home']);
		expect(
			ids(
				resolveBottomLinks({ activeBottomLink: 'home', isSignedIn: false, isAdministrator: true })
			)
		).toEqual(['home']);
	});

	it('adds the administration entry of the bottom bar for administrators', () => {
		const links = resolveBottomLinks({
			activeBottomLink: 'playlists',
			isSignedIn: true,
			isAdministrator: true
		});

		expect(links.map(({ id, active }) => [id, active])).toEqual([
			['home', false],
			['playlists', true],
			['admin', false]
		]);
	});

	it('marks only the matching entry of the administration bar', () => {
		const active = (href: string) =>
			ids(resolveAdminBottomLinks(href).filter((link) => link.active));

		expect(active('/admin')).toEqual(['admin-overview']);
		expect(active('/admin/songs')).toEqual(['admin-songs']);
		expect(active('/admin/users')).toEqual(['admin-users']);
		expect(active('/admin/activity-log')).toEqual([]);
	});

	it('encodes the ids and paths that go into an address', () => {
		expect(resolveProfileHref('owner/with space')).toBe('/user/owner%2Fwith%20space');
		expect(resolveProfileHref(null)).toBe('/auth/login?returnTo=%2F');
		expect(loginHref('/search?query=a b')).toBe('/auth/login?returnTo=%2Fsearch%3Fquery%3Da%20b');
	});
});

describe('Profile presentation', () => {
	it('uses a trimmed profile name or email for the signed-in greeting', () => {
		expect(
			resolveProfilePresentation({ name: '  Taylor Vale  ', email: 'person@example.test' }, true)
		).toEqual({ displayName: 'Taylor Vale', greeting: 'Hello, Taylor Vale', initials: 'TV' });
		expect(
			resolveProfilePresentation({ name: '  ', email: ' person@example.test ' }, true).greeting
		).toBe('Hello, person@example.test');
	});

	it('shows nothing of a user without a session', () => {
		expect(
			resolveProfilePresentation({ name: 'Taylor Vale', email: 'taylor@example.test' }, false)
		).toEqual({ displayName: 'Sign in', greeting: 'Discover your music', initials: '?' });
	});
});
