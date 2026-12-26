/**
 * Checks that the compiled server starts and that a visitor can sign in, use the app and sign out,
 * against a simulated API and identity provider. The permissions and validation of each route are
 * tested with Vitest.
 */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { test } from 'node:test';
import { exportJWK, generateKeyPair, SignJWT } from 'jose';

import { appFetch, close, listen, withApp } from '#scripts/compiled-app.mjs';

const CLIENT_ID = 'smoke-client';
const ACCESS_TOKEN = 'private-smoke-token';
const PLAYLIST_ID = '44444444-4444-4444-8444-444444444444';
const COVER = Buffer.from(
	'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aFO8AAAAASUVORK5CYII=',
	'base64'
);

function sendJson(response, value, status = 200) {
	response.writeHead(status, { 'Content-Type': 'application/json' });
	response.end(JSON.stringify(value));
}

async function readBody(request) {
	let body = '';
	for await (const chunk of request) {
		body += chunk;
	}

	return body;
}

/** Issues an identity with the nonce of the last sign-in request, as the provider would. */
async function createIdentityProvider() {
	const { privateKey, publicKey } = await generateKeyPair('RS256');
	const provider = { origin: '', nonce: '' };
	const server = createServer(async (request, response) => {
		const { origin } = provider;

		if (request.url === '/keys') {
			sendJson(response, { keys: [await exportJWK(publicKey)] });
		} else if (request.url === '/token') {
			const idToken = await new SignJWT({ nonce: provider.nonce, name: 'Alex' })
				.setProtectedHeader({ alg: 'RS256' })
				.setIssuer(origin)
				.setAudience(CLIENT_ID)
				.setSubject('42')
				.setIssuedAt()
				.setExpirationTime('1h')
				.sign(privateKey);

			sendJson(response, {
				access_token: ACCESS_TOKEN,
				id_token: idToken,
				token_type: 'Bearer',
				expires_in: 3600
			});
		} else {
			sendJson(response, {
				issuer: origin,
				authorization_endpoint: `${origin}/authorize`,
				token_endpoint: `${origin}/token`,
				jwks_uri: `${origin}/keys`,
				end_session_endpoint: `${origin}/logout`,
				response_types_supported: ['code'],
				subject_types_supported: ['public'],
				id_token_signing_alg_values_supported: ['RS256']
			});
		}
	});
	provider.origin = await listen(server);

	return { provider, server };
}

function toPage(items) {
	return {
		items,
		pageNumber: 1,
		pageSize: 100,
		totalItemCount: items.length,
		hasNextPage: false,
		hasPreviousPage: false
	};
}

function createSong(id, title, details = {}) {
	return {
		id,
		title,
		artist: 'Actual creator',
		ownerUserId: '42',
		duration: 120,
		audioStatus: 'Completed',
		tags: ['Indie'],
		isExplicit: false,
		coAuthors: [],
		...details
	};
}

/** Answers what the journey asks for and remembers every request. */
async function createApi() {
	const requests = [];
	let playlist = {
		id: PLAYLIST_ID,
		name: 'Managed playlist',
		ownerName: 'Actual creator',
		description: 'Real description',
		visibility: 'Private',
		updatedAt: '2026-10-09T10:00:00Z',
		role: 'Owner',
		trackCount: 0,
		coverTrackIds: []
	};
	const song = createSong('first', 'Real API track');
	const savePlaylist = ({ body }) => {
		const { name, description, visibility } = JSON.parse(body);
		playlist = { ...playlist, name, description, visibility };

		return playlist;
	};

	const answers = {
		'GET /genres/available': () => [{ genre: 'Indie', incompatibleWith: [] }],
		'GET /mixes': () => [],
		'GET /playlists/featured': () => ({
			playList: { ...playlist, name: 'Featured playlist', visibility: 'Public' },
			durationSeconds: 120,
			mostPlayedTracks: [song]
		}),
		'GET /playlists/users/42': () => toPage([playlist]),
		'POST /playlists': savePlaylist,
		[`GET /playlists/${PLAYLIST_ID}`]: () => playlist,
		[`PUT /playlists/${PLAYLIST_ID}`]: savePlaylist,
		[`GET /playlists/${PLAYLIST_ID}/tracks`]: () => toPage([]),
		'GET /tracks': () => toPage([{ track: createSong('found', 'Verified search result') }]),
		'GET /albums': () => toPage([]),
		'GET /playlists': () => toPage([]),
		'GET /users': () => toPage([]),
		'GET /tracks/first/stream': () => ({
			manifestUrl: 'https://media.example/audio.m4a',
			ticket: 'temporary-stream-ticket',
			expiresInSeconds: 3600,
			listenId: 'listen-one',
			previewDurationSeconds: null
		}),
		'GET /tracks/users/42': () =>
			toPage([
				createSong('owned', 'Uploaded owned song'),
				createSong('pending', 'Queued own song', { audioStatus: 'Pending', duration: 0 }),
				createSong('foreign', 'Associated foreign song', { ownerUserId: '43' })
			]),
		'GET /users/42': () => ({ id: '42', name: 'Actual creator' }),
		'GET /users/42/listening-history': () => [song],
		'GET /users/42/listening-stats': () => ({
			tracksThisWeek: 2,
			secondsThisWeek: 120,
			streakDays: 1
		})
	};
	const server = createServer(async (request, response) => {
		const { pathname } = new URL(request.url, 'http://api.example');
		const body = await readBody(request);
		requests.push({ pathname, authorization: request.headers.authorization });

		if (pathname.endsWith('/cover')) {
			response.writeHead(200, { 'Content-Type': 'image/png' });
			response.end(COVER);

			return;
		}

		const answer = answers[`${request.method} ${pathname}`];

		if (answer) {
			sendJson(response, answer({ body }));
		} else {
			sendJson(response, { title: `Nothing answers ${request.method} ${pathname}` }, 404);
		}
	});

	return { origin: await listen(server), requests, server };
}

test('starts without settings, ignores demo mode and stays closed', () =>
	withApp({ DEMO: 'true' }, async (origin) => {
		const authentication = await appFetch(`${origin}/auth`);
		const authenticationHtml = await authentication.text();

		assert.equal((await appFetch(origin)).status, 200);
		assert.equal(authentication.status, 200);
		assert.ok(!authenticationHtml.includes('mode=register'));
		assert.equal((await appFetch(`${origin}/library`)).status, 303);
		assert.equal((await appFetch(`${origin}/api/likes`)).status, 401);
		assert.equal((await appFetch(`${origin}/api/search?query=song`)).status, 503);
		assert.equal((await appFetch(`${origin}/auth/login`)).status, 503);
		assert.equal((await appFetch(`${origin}/auth/logout`)).status, 405);
	}));

test('signs in, browses, changes a playlist, plays and signs out', async (journey) => {
	const { provider, server: identityServer } = await createIdentityProvider();
	const { origin: apiOrigin, requests, server: apiServer } = await createApi();
	const settings = {
		API_BASE_URL: apiOrigin,
		ZITADEL_ISSUER: provider.origin,
		ZITADEL_CLIENT_ID: CLIENT_ID,
		SESSION_SECRET: 'a-smoke-test-session-secret-12345678901234567890',
		AUTH_ALLOW_INSECURE_HTTP: 'true'
	};
	const cookies = new Map();

	/** Requests a path with the cookies of the visitor and keeps the ones the answer sets. */
	async function visit(url, options = {}) {
		const response = await appFetch(url, {
			...options,
			headers: {
				...options.headers,
				Cookie: [...cookies].map(([name, value]) => `${name}=${value}`).join('; ')
			}
		});

		for (const cookie of response.headers.getSetCookie()) {
			const [, name, value] = cookie.match(/^([^=]+)=([^;]*)/);

			if (value === '' || /max-age=0/i.test(cookie)) {
				cookies.delete(name);
			} else {
				cookies.set(name, value);
			}
		}

		return response;
	}

	async function readPage(url) {
		const response = await visit(url);
		const html = await response.text();

		assert.equal(response.status, 200, url);
		assert.equal(response.headers.get('cache-control'), 'private, no-store');
		assert.ok(!html.includes(ACCESS_TOKEN), `${url} exposes the access token.`);

		return html;
	}

	try {
		await withApp(settings, async (origin) => {
			await journey.test('limits scripts to the app and its own nonce', async () => {
				const home = await visit(origin);
				const contentPolicy = home.headers.get('content-security-policy');
				const [, nonce] = contentPolicy.match(/script-src 'self' 'nonce-([^']+)'/) ?? [];

				assert.equal(home.status, 200);
				assert.match(contentPolicy, /frame-ancestors 'none'/);
				assert.ok(nonce);
				assert.ok((await home.text()).includes(`<script nonce="${nonce}">`));
				assert.equal(requests.length, 0, 'Anonymous Home must not load private collections.');
			});

			await journey.test('signs in through the identity provider', async () => {
				const login = await visit(`${origin}/auth/login?returnTo=/library`);
				const authorization = new URL(login.headers.get('location'));
				provider.nonce = authorization.searchParams.get('nonce');

				assert.equal(login.status, 302);
				assert.equal(authorization.origin, provider.origin);

				const callback = await visit(
					`${origin}/auth/callback?code=one-time&state=${authorization.searchParams.get('state')}`
				);

				assert.equal(callback.status, 303);
				assert.equal(callback.headers.get('location'), '/library');
				assert.ok(callback.headers.getSetCookie().every((cookie) => /httponly/i.test(cookie)));
			});

			await journey.test('shows the data of the signed-in user on Home', async () => {
				const html = await readPage(origin);

				assert.ok(html.includes('Real API track'));
				assert.ok(html.includes('Featured playlist'));
				assert.ok(html.includes('/api/tracks/first/cover?size=medium'));
				assert.ok(!html.includes('Late Night Drive'), 'Home shows sample content.');
				assert.equal(requests.at(-1).authorization, `Bearer ${ACCESS_TOKEN}`);
			});

			await journey.test('does not send an unchanged cover again', async () => {
				const url = `${origin}/api/tracks/first/cover?size=small`;
				const cover = await visit(url);
				const unchanged = await visit(url, {
					headers: { 'If-None-Match': cover.headers.get('etag') }
				});

				assert.equal(cover.status, 200);
				assert.equal(cover.headers.get('content-type'), 'image/png');
				assert.deepEqual(Buffer.from(await cover.arrayBuffer()), COVER);
				assert.equal(unchanged.status, 304);
			});

			await journey.test('renders the pages of the catalog and of the own songs', async () => {
				const search = await readPage(`${origin}/search?query=verified-search&category=songs`);
				assert.ok(search.includes('<title>“verified-search” - Search - Musify</title>'));
				assert.ok(search.includes('aria-label="Song results"'));
				assert.ok(search.includes('Verified search result'));

				const music = await readPage(`${origin}/music`);
				assert.ok(music.includes('Uploaded owned song'));
				assert.ok(music.includes('Queued own song'));
				// Songs the user co-authors are managed from Music too.
				assert.ok(music.includes('Associated foreign song'));

				const created = await readPage(`${origin}/user/42/songs`);
				assert.ok(created.includes('Actual creator'));
				assert.ok(created.includes('Uploaded owned song'));
				assert.ok(!created.includes('Queued own song'));
				assert.ok(!created.includes('Associated foreign song'));

				const upload = await readPage(`${origin}/upload`);
				assert.ok(upload.includes('Files to upload'));
				assert.ok(upload.includes('aria-label="Choose songs"'));
			});

			await journey.test('creates and edits a playlist that the library then shows', async () => {
				const headers = { Origin: origin, 'Content-Type': 'application/json' };
				const details = { name: 'Created playlist', description: null, visibility: 'Private' };
				const creation = await visit(`${origin}/api/playlists`, {
					method: 'POST',
					headers,
					body: JSON.stringify({ ...details, pictureIntentId: null })
				});
				const edit = await visit(`${origin}/api/playlists/${PLAYLIST_ID}`, {
					method: 'PUT',
					headers,
					body: JSON.stringify({ ...details, name: 'Edited playlist' })
				});

				assert.equal(creation.status, 200);
				assert.equal(edit.status, 200);
				assert.ok((await readPage(`${origin}/library`)).includes('Edited playlist'));
				assert.ok(
					(await readPage(`${origin}/playlists/${PLAYLIST_ID}`)).includes('Edited playlist')
				);
			});

			await journey.test('opens the stream of a song', async () => {
				const stream = await visit(`${origin}/api/tracks/first/stream`);

				assert.equal(stream.status, 200);
				assert.equal((await stream.json()).ticket, 'temporary-stream-ticket');
			});

			await journey.test('signs out here and at the identity provider', async () => {
				const forged = await visit(`${origin}/auth/logout`, {
					method: 'POST',
					headers: { Origin: 'https://other.example' }
				});
				assert.equal(forged.status, 403);
				assert.equal((await visit(`${origin}/library`)).status, 200);

				const logout = await visit(`${origin}/auth/logout`, {
					method: 'POST',
					headers: { Origin: origin }
				});
				assert.equal(logout.status, 303);
				assert.equal(new URL(logout.headers.get('location')).origin, provider.origin);
				assert.equal((await visit(`${origin}/api/playback/queue`)).status, 401);
			});
		});
	} finally {
		await Promise.all([close(identityServer), close(apiServer)]);
	}
});
