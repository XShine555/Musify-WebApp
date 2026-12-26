/**
 * Checks discovery, albums and profiles in the compiled server against a simulated API. The
 * permissions and validation of each route are tested with Vitest.
 */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { test } from 'node:test';

import { createSessionCodec, SESSION_COOKIE } from '#lib/server/session';
import { appFetch, close, listen, withApp } from '#scripts/compiled-app.mjs';

const albumId = '11111111-1111-4111-8111-111111111111';
const trackId = '22222222-2222-4222-8222-222222222222';
const intentId = '33333333-3333-4333-8333-333333333333';
const secret = 'a-discovery-test-session-secret-12345678901234567890';
const track = {
	id: trackId,
	title: 'Completed own song',
	artist: 'Alex',
	ownerUserId: '42',
	duration: 120,
	audioStatus: 'Completed',
	tags: ['Indie'],
	isExplicit: false,
	coAuthors: []
};
const album = {
	id: albumId,
	title: 'Created album',
	ownerUserId: '42',
	ownerName: 'Alex',
	releaseYear: 1999,
	trackCount: 0,
	coverTrackIds: []
};
const publicPlaylist = {
	id: intentId,
	name: 'Found playlist',
	ownerName: 'Actual creator',
	description: null,
	visibility: 'Public',
	updatedAt: '2026-10-09T10:00:00Z',
	role: 'None',
	trackCount: 2,
	coverTrackIds: []
};
let created = false;
let following = false;
const requests = [];
const page = (items) => ({
	items,
	pageNumber: 1,
	totalItemCount: items.length,
	hasNextPage: false,
	hasPreviousPage: false
});
const api = createServer(async (request, response) => {
	const url = new URL(request.url, 'http://api.example');
	let body = '';
	for await (const chunk of request) {
		body += chunk;
	}

	requests.push({
		path: url.pathname,
		method: request.method,
		authorization: request.headers.authorization,
		cookie: request.headers.cookie,
		body: body ? body : null,
		query: url.search
	});
	const send = (value, status = 200) => {
		response.writeHead(status, { 'Content-Type': 'application/json' });
		response.end(JSON.stringify(value));
	};

	if (url.pathname === '/storage') {
		response.setHeader('Access-Control-Allow-Origin', '*');
		response.setHeader('Access-Control-Allow-Methods', 'PUT, OPTIONS');
		response.setHeader('Access-Control-Allow-Headers', 'content-type, if-none-match');
		response.writeHead(200);
		response.end();

		return;
	}

	if (request.headers.authorization !== 'Bearer discovery-private-token') {
		send({}, 401);

		return;
	}

	if (url.pathname === '/genres') {
		send([{ genre: 'Indie', trackCount: 1 }]);

		return;
	}

	if (url.pathname.startsWith('/tracks/users/')) {
		send(
			page(
				url.pathname.endsWith('/42')
					? [
							track,
							{ ...track, id: intentId, title: 'Pending own song', audioStatus: 'Pending' },
							{ ...track, id: albumId, title: 'Foreign song', ownerUserId: '43' }
						]
					: [{ ...track, ownerUserId: '43', title: 'Creator song' }]
			)
		);

		return;
	}

	if (url.pathname === '/tracks') {
		send(page([{ track }]));

		return;
	}

	if (url.pathname.endsWith('/profile')) {
		send({
			id: '43',
			name: 'Actual creator',
			followersCount: following ? 3 : 2,
			followingCount: 4,
			isFollowing: following
		});

		return;
	}

	if (url.pathname.endsWith('/follow')) {
		following = request.method === 'POST';
		response.writeHead(204);
		response.end();

		return;
	}

	if (url.pathname === '/users/43') {
		send({ id: '43', name: 'Actual creator' });

		return;
	}

	if (url.pathname === '/users') {
		send(page([{ id: '43', name: 'Actual creator', followersCount: 2 }]));

		return;
	}

	if (url.pathname.startsWith('/playlists/users/')) {
		send(page([]));

		return;
	}

	if (url.pathname === '/playlists') {
		send(page([publicPlaylist]));

		return;
	}

	if (url.pathname.startsWith('/albums/users/')) {
		send(page(created && url.pathname.endsWith('/42') ? [album] : []));

		return;
	}

	if (url.pathname === '/albums/upload-picture') {
		send({
			intentId,
			uploadUrl: `${apiOrigin}/storage?X-Amz-SignedHeaders=content-type%3Bif-none-match`,
			contentType: 'image/png',
			expiresInSeconds: 60
		});

		return;
	}

	if (url.pathname === '/albums' && request.method === 'POST') {
		created = true;
		album.title = JSON.parse(body).title;
		send(album, 201);

		return;
	}

	if (url.pathname === '/albums') {
		send(page(created ? [{ album }] : []));

		return;
	}

	if (url.pathname === `/albums/${albumId}/tracks`) {
		send(page(created ? [track] : []));

		return;
	}

	if (url.pathname === `/albums/${albumId}` && request.method === 'PUT') {
		Object.assign(album, JSON.parse(body));
		send(album);

		return;
	}

	if (url.pathname === `/albums/${albumId}` && request.method === 'DELETE') {
		created = false;
		response.writeHead(204);
		response.end();

		return;
	}

	if (url.pathname === `/albums/${albumId}`) {
		send(album, created ? 200 : 404);

		return;
	}

	if (url.pathname.startsWith('/albums/') && request.method === 'POST') {
		album.trackCount += 1;
		response.writeHead(204);
		response.end();

		return;
	}

	if (url.pathname === '/likes') {
		send(page([]));

		return;
	}

	send({}, 404);
});
const apiOrigin = await listen(api);
const session = {
	user: { sub: '42', name: 'Alex', email: '', picture: '' },
	accessToken: 'discovery-private-token',
	idToken: 'private-identity-token',
	expiresAt: Math.floor(Date.now() / 1000) + 3600
};
const cookieValue = await createSessionCodec(secret).encode(session);
const settings = {
	API_BASE_URL: apiOrigin,
	ZITADEL_ISSUER: 'https://oidc.example',
	ZITADEL_CLIENT_ID: 'discovery-test',
	SESSION_SECRET: secret
};

test('discovers music, manages an album and follows a user', async (journey) => {
	try {
		await withApp(settings, (origin) => runJourney(journey, origin));
	} finally {
		await close(api);
	}
});

async function runJourney(journey, origin) {
	const headers = {
		Cookie: `${SESSION_COOKIE}=${cookieValue}`,
		Origin: origin,
		'Content-Type': 'application/json'
	};

	await journey.test('renders the pages with their icons and without private data', async () => {
		for (const path of ['/albums', '/albums/create', '/user/43', '/search?query=own']) {
			const response = await appFetch(origin + path, { headers });
			assert.equal(response.status, 200, path);
			assert.equal(response.headers.get('cache-control'), 'private, no-store');
			const html = await response.text();
			assert.ok(!html.includes(session.accessToken));
			assert.match(html, /<svg\b[^>]*>[\s\S]*?<path\b/);
			assert.doesNotMatch(html, /https?:\/\/api\.iconify\.design\b/);

			if (path.startsWith('/search')) {
				assert.ok(html.includes('Found playlist'));
			}

			if (path === '/albums/create') {
				assert.ok(html.includes('Completed own song'));
				assert.ok(!html.includes('Pending own song'));
				assert.ok(!html.includes('Foreign song'));
			}
		}

		assert.ok(
			requests.some(
				(request) =>
					request.path === '/playlists/users/43' && request.query.includes('onlyPublic=true')
			)
		);
	});

	await journey.test('creates an album once, with its songs', async () => {
		const creation = await appFetch(`${origin}/api/albums`, {
			method: 'POST',
			headers,
			body: JSON.stringify({
				title: 'Verified album',
				description: null,
				pictureIntentId: intentId,
				trackIds: [trackId]
			})
		});

		assert.equal(creation.status, 200);
		assert.deepEqual(await creation.json(), { albumId, failedTrackIds: [] });
		assert.equal(
			requests.filter((request) => request.path === '/albums' && request.method === 'POST').length,
			1
		);
		assert.equal(album.trackCount, 1);
	});

	await journey.test('edits the album and keeps its release year', async () => {
		const editPage = await appFetch(`${origin}/albums/${albumId}/edit`, { headers });
		assert.equal(editPage.status, 200);
		assert.ok((await editPage.text()).includes('Verified album'));

		const change = await appFetch(`${origin}/api/albums/${albumId}`, {
			method: 'PUT',
			headers,
			body: JSON.stringify({ title: 'Renamed album', description: null, trackIds: [trackId] })
		});
		assert.equal(change.status, 200);
		assert.deepEqual(await change.json(), { albumId, failedTrackIds: [] });
		assert.equal(album.title, 'Renamed album');
		assert.equal(album.releaseYear, 1999);
	});

	await journey.test('deletes the album', async () => {
		const deletion = await appFetch(`${origin}/api/albums/${albumId}`, {
			method: 'DELETE',
			headers
		});

		assert.equal(deletion.status, 204);
		assert.ok(!created);
	});

	await journey.test('follows and unfollows from the form of the profile', async () => {
		for (const isFollowing of [true, false]) {
			const response = await appFetch(`${origin}/user/43?/follow`, {
				method: 'POST',
				headers: { ...headers, 'Content-Type': 'application/x-www-form-urlencoded' },
				body: `following=${isFollowing}`
			});

			assert.equal(response.status, 200);
			assert.equal(following, isFollowing);
		}
	});

	if (process.env.DISCOVERY_BROWSER_CHECK === 'true') {
		await journey.test('creates albums and follows in Chrome, in both themes', () =>
			checkInBrowser(origin)
		);
	}
}

async function checkInBrowser(origin) {
	const { createRequire } = await import('node:module');
	const { chromium } = createRequire(process.cwd() + '/package.json')(
		process.env.DISCOVERY_PLAYWRIGHT_PATH
	);
	const browser = await chromium.launch({
		headless: true,
		executablePath: process.env.DISCOVERY_CHROME_PATH
	});
	try {
		const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
		await context.route(origin + '/**', (route) =>
			route.continue({ headers: { ...route.request().headers(), 'x-forwarded-proto': 'http' } })
		);
		await context.addCookies([{ name: SESSION_COOKIE, value: cookieValue, url: origin }]);
		const tab = await context.newPage();
		const errors = [];
		tab.on('pageerror', (error) => errors.push(error.message));
		for (const theme of ['dark', 'light']) {
			await tab.goto(origin + '/albums/create?theme=' + theme, { waitUntil: 'networkidle' });
			await tab.getByRole('button', { name: 'Add', exact: true }).click();
			assert.equal(await tab.getByRole('button', { name: 'Remove', exact: true }).count(), 1);
			await tab.getByPlaceholder('Enter the album title').fill('Browser album ' + theme);
			await tab.locator('input[type=file]').setInputFiles({
				name: 'cover.png',
				mimeType: 'image/png',
				buffer: Buffer.from(
					'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jVfQAAAAASUVORK5CYII=',
					'base64'
				)
			});
			await tab.getByRole('button', { name: 'Create album', exact: true }).click();
			await tab.waitForURL((url) => url.pathname === '/albums');
			await tab.getByText('Browser album ' + theme, { exact: true }).waitFor();
			// The address no longer carries the theme; the cookie keeps it between pages.
			assert.equal(await tab.locator('[data-theme]').first().getAttribute('data-theme'), theme);
			await tab.goto(origin + '/user/43?theme=' + theme, { waitUntil: 'networkidle' });
			await tab.getByRole('button', { name: 'Follow', exact: true }).click();
			await tab.getByRole('button', { name: 'Unfollow', exact: true }).waitFor();
			await tab.getByRole('button', { name: 'Unfollow', exact: true }).click();
			await tab.getByRole('button', { name: 'Follow', exact: true }).waitFor();
			await tab.getByRole('link', { name: 'See all', exact: true }).click();
			await tab.getByRole('link', { name: 'Back to profile' }).click();
			await tab.getByRole('heading', { name: 'Actual creator' }).waitFor();
		}

		assert.deepEqual(errors, []);
		assert.ok(
			requests
				.filter((request) => request.path === '/storage')
				.every((request) => !request.cookie && !request.authorization)
		);
	} finally {
		await browser.close();
	}
}
