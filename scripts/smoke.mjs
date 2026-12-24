import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { createServer as createSocketServer } from 'node:net';

import { createSessionCodec, SESSION_COOKIE } from '#lib/server/session';

function appFetch(input, options = {}) {
	const headers = new Headers(options.headers);
	headers.set('x-forwarded-proto', 'http');

	return fetch(input, { ...options, headers });
}

async function availablePort() {
	const socket = createSocketServer();
	socket.listen(0, '127.0.0.1');
	await once(socket, 'listening');
	const port = socket.address().port;
	await new Promise((resolve) => socket.close(resolve));

	return port;
}

async function withApp(settings, run) {
	const port = await availablePort();
	const origin = `http://127.0.0.1:${port}`;
	const server = spawn(process.execPath, ['build/index.js'], {
		cwd: process.cwd(),
		env: {
			...process.env,
			API_BASE_URL: '',
			ZITADEL_ISSUER: '',
			ZITADEL_CLIENT_ID: '',
			ZITADEL_CLIENT_SECRET: '',
			SESSION_SECRET: '',
			AUTH_ALLOW_INSECURE_HTTP: 'false',
			...settings,
			AUTH_REDIRECT_URI: `${origin}/auth/callback`,
			AUTH_POST_LOGOUT_URI: `${origin}/`,
			HOST: '127.0.0.1',
			PORT: String(port),
			PROTOCOL_HEADER: 'x-forwarded-proto'
		},
		stdio: ['ignore', 'pipe', 'pipe']
	});
	let output = '';
	server.stdout.on('data', (chunk) => (output += chunk));
	server.stderr.on('data', (chunk) => (output += chunk));
	try {
		let ready = false;
		for (let attempt = 0; attempt < 100; attempt++) {
			if (server.exitCode !== null) {
				throw new Error(`The server exited: ${output}`);
			}

			try {
				ready = (await appFetch(`${origin}/health`)).ok;
			} catch {}

			if (ready) {
				break;
			}

			await new Promise((resolve) => setTimeout(resolve, 100));
		}

		assert.ok(ready, `The server did not start: ${output}`);
		await run(origin);
	} finally {
		const closed = once(server, 'close');
		server.kill();
		await closed;
	}
}

await withApp({ DEMO: 'true' }, async (origin) => {
	assert.equal((await appFetch(origin)).status, 200);
	const homeRedirect = await appFetch(origin, { redirect: 'manual' });
	assert.equal(homeRedirect.status, 200);
	assert.equal((await appFetch(`${origin}/auth`)).status, 200);
	assert.equal((await appFetch(`${origin}/auth/login`)).status, 503);
	assert.equal((await appFetch(`${origin}/auth/callback`)).status, 400);
	assert.equal((await appFetch(`${origin}/api/likes`)).status, 401);
	assert.equal((await appFetch(`${origin}/api/search?query=song`)).status, 503);
	assert.equal((await appFetch(`${origin}/search?query=song`, { redirect: 'manual' })).status, 503);
	assert.equal((await appFetch(`${origin}/liked`, { redirect: 'manual' })).status, 303);
	assert.equal((await appFetch(`${origin}/upload`, { redirect: 'manual' })).status, 303);
	assert.equal((await appFetch(`${origin}/library`, { redirect: 'manual' })).status, 303);
	assert.equal((await appFetch(`${origin}/music`, { redirect: 'manual' })).status, 303);
	assert.equal((await appFetch(`${origin}/user/42/songs`, { redirect: 'manual' })).status, 503);
	for (const [path, method] of [
		['/api/playlists', 'POST'],
		['/api/playlists/upload-picture', 'POST'],
		['/api/playlists/11111111-1111-4111-8111-111111111111', 'PUT']
	]) {
		assert.equal(
			(await appFetch(`${origin}${path}`, { method, headers: { Origin: origin } })).status,
			401
		);
	}

	for (const operation of ['reserve', 'confirm']) {
		assert.equal(
			(
				await appFetch(`${origin}/api/uploads/${operation}`, {
					method: 'POST',
					headers: { Origin: origin }
				})
			).status,
			401
		);
	}

	assert.equal((await appFetch(`${origin}/api/playlists/playlist-one/tracks`)).status, 503);
	assert.equal(
		(
			await appFetch(
				`${origin}/api/playlists/44444444-4444-4444-8444-444444444444/tracks/66666666-6666-4666-8666-666666666666`,
				{ method: 'DELETE', headers: { Origin: origin } }
			)
		).status,
		401
	);
	assert.equal(
		(await appFetch(`${origin}/api/likes/toggle`, { method: 'POST', headers: { Origin: origin } }))
			.status,
		401
	);
	assert.equal((await appFetch(`${origin}/api/tracks/first/stream`)).status, 503);
	assert.equal((await appFetch(`${origin}/api/tracks/first/cover`)).status, 503);
	assert.equal(
		(
			await appFetch(`${origin}/api/listens/listen-one/progress`, {
				method: 'PUT',
				headers: { Origin: origin, 'Content-Type': 'application/json' },
				body: JSON.stringify({ playedSeconds: 1 })
			})
		).status,
		401
	);
	assert.equal((await appFetch(`${origin}/auth/logout`)).status, 405);
	assert.equal(
		(
			await appFetch(`${origin}/auth/logout`, {
				method: 'POST',
				headers: { Origin: 'https://other.example' }
			})
		).status,
		403
	);
	const logout = await appFetch(`${origin}/auth/logout`, {
		method: 'POST',
		headers: { Origin: origin },
		redirect: 'manual'
	});
	assert.equal(logout.status, 303, await logout.text());
	assert.equal(logout.headers.get('location'), '/');
});

const requests = [];
const managedPlaylistId = '44444444-4444-4444-8444-444444444444';
let managedPlaylist = {
	id: managedPlaylistId,
	name: 'Managed playlist',
	ownerName: 'Actual creator',
	description: 'Real description',
	visibility: 'Private',
	updatedAt: '2026-10-09T10:00:00Z',
	role: 'Owner',
	trackCount: 0,
	coverTrackIds: []
};
const uploadReservation = {
	audioIntentId: '11111111-1111-4111-8111-111111111111',
	pictureIntentId: '22222222-2222-4222-8222-222222222222',
	audioContentType: 'audio/wav',
	pictureContentType: 'image/png',
	audioUploadUrl: 'https://storage.example/audio',
	pictureUploadUrl: 'https://storage.example/picture',
	expiresInSeconds: 120
};
const identity = createServer((request, response) => {
	const issuer = `http://127.0.0.1:${identity.address().port}`;
	response.writeHead(200, { 'Content-Type': 'application/json' });
	response.end(
		JSON.stringify({
			issuer,
			authorization_endpoint: `${issuer}/authorize`,
			token_endpoint: `${issuer}/token`,
			jwks_uri: `${issuer}/keys`,
			end_session_endpoint: `${issuer}/logout`,
			response_types_supported: ['code'],
			grant_types_supported: ['authorization_code', 'refresh_token'],
			token_endpoint_auth_methods_supported: ['client_secret_basic'],
			subject_types_supported: ['public'],
			id_token_signing_alg_values_supported: ['RS256']
		})
	);
});

identity.listen(0, '127.0.0.1');
await once(identity, 'listening');
const localIssuer = `http://127.0.0.1:${identity.address().port}`;
const identitySettings = {
	ZITADEL_ISSUER: localIssuer,
	ZITADEL_CLIENT_ID: 'existing-client',
	ZITADEL_CLIENT_SECRET: 'existing-secret',
	SESSION_SECRET: 'development-smoke-session-secret-1234567890'
};

try {
	await withApp(identitySettings, async (origin) => {
		assert.equal((await appFetch(`${origin}/auth/login`)).status, 503);
	});

	await withApp({ ...identitySettings, AUTH_ALLOW_INSECURE_HTTP: 'true' }, async (origin) => {
		const login = await appFetch(`${origin}/auth/login`, { redirect: 'manual' });
		assert.equal(login.status, 302);
		const authorization = new URL(login.headers.get('location'));
		assert.equal(authorization.origin, localIssuer);
		assert.equal(authorization.searchParams.get('redirect_uri'), `${origin}/auth/callback`);
		assert.equal(authorization.searchParams.get('code_challenge_method'), 'S256');
		assert.ok(login.headers.get('set-cookie').includes('HttpOnly'));

		const logoutCodec = createSessionCodec(identitySettings.SESSION_SECRET);
		const logoutCookie = await logoutCodec.encode({
			user: { sub: '42', name: 'Tester', email: '', picture: '' },
			accessToken: 'private-token',
			idToken: 'private-id-token',
			expiresAt: Math.floor(Date.now() / 1000) + 3600
		});
		const logout = await appFetch(`${origin}/auth/logout`, {
			method: 'POST',
			redirect: 'manual',
			headers: { Origin: origin, Cookie: `${SESSION_COOKIE}=${logoutCookie}` }
		});
		assert.equal(logout.status, 303);
		assert.equal(new URL(logout.headers.get('location')).origin, localIssuer);
	});
} finally {
	await new Promise((resolve) => identity.close(resolve));
}

const api = createServer((request, response) => {
	requests.push({ url: request.url, authorization: request.headers.authorization });
	const requestUrl = new URL(request.url, 'http://api.example');
	if (requestUrl.pathname === '/tracks/users/42') {
		response.setHeader('Content-Type', 'application/json');
		response.end(
			JSON.stringify({
				pageNumber: 1,
				pageSize: Number(requestUrl.searchParams.get('pageSize')),
				totalItemCount: 3,
				hasNextPage: false,
				items: [
					{
						id: 'music-owned',
						title: 'Uploaded owned song',
						artist: 'Actual creator',
						ownerUserId: '42',
						duration: 120,
						audioStatus: 'Completed',
						tags: ['Indie'],
						isExplicit: false,
						coAuthors: []
					},
					{
						id: 'music-pending',
						title: 'Queued own song',
						artist: 'Actual creator',
						ownerUserId: '42',
						duration: 0,
						audioStatus: 'Pending',
						tags: ['Pop'],
						isExplicit: false,
						coAuthors: []
					},
					{
						id: 'music-foreign',
						title: 'Associated foreign song',
						artist: 'Another owner',
						ownerUserId: '43',
						duration: 120,
						audioStatus: 'Completed',
						tags: ['Jazz'],
						isExplicit: false,
						coAuthors: []
					}
				]
			})
		);

		return;
	}

	if (requestUrl.pathname === '/users/42') {
		response.setHeader('Content-Type', 'application/json');
		response.end(JSON.stringify({ id: '42', name: 'Actual creator' }));

		return;
	}

	if (
		request.method === 'DELETE' &&
		requestUrl.pathname ===
			`/playlists/${managedPlaylistId}/tracks/66666666-6666-4666-8666-666666666666`
	) {
		response.writeHead(204);
		response.end();

		return;
	}

	if (requestUrl.pathname.startsWith('/playlists/55555555-5555-4555-8555-555555555555')) {
		response.writeHead(403);
		response.end();

		return;
	}

	if (requestUrl.pathname === '/playlists/users/42') {
		response.setHeader('Content-Type', 'application/json');
		response.end(
			JSON.stringify({
				pageNumber: 1,
				hasNextPage: false,
				totalItemCount: 1,
				items: [managedPlaylist]
			})
		);

		return;
	}

	if (requestUrl.pathname === `/playlists/${managedPlaylistId}/tracks`) {
		response.setHeader('Content-Type', 'application/json');
		response.end(
			JSON.stringify({ pageNumber: 1, hasNextPage: false, totalItemCount: 0, items: [] })
		);

		return;
	}

	if (requestUrl.pathname === `/playlists/${managedPlaylistId}` && request.method === 'GET') {
		response.setHeader('Content-Type', 'application/json');
		response.end(JSON.stringify(managedPlaylist));

		return;
	}

	if (
		(requestUrl.pathname === '/playlists' && request.method === 'POST') ||
		(requestUrl.pathname === `/playlists/${managedPlaylistId}` && request.method === 'PUT')
	) {
		let body = '';
		request.on('data', (chunk) => {
			body += chunk;
		});
		request.on('end', () => {
			const metadata = JSON.parse(body);
			const isUpdate = request.method === 'PUT';
			assert.equal('pictureIntentId' in metadata, !isUpdate);
			managedPlaylist = {
				...managedPlaylist,
				name: metadata.name,
				description: metadata.description,
				visibility: metadata.visibility
			};
			response.setHeader('Content-Type', 'application/json');
			response.end(JSON.stringify(managedPlaylist));
		});

		return;
	}

	if (requestUrl.pathname === '/genres/available') {
		response.setHeader('Content-Type', 'application/json');
		response.end(JSON.stringify([{ genre: 'Indie', incompatibleWith: [] }]));

		return;
	}

	if (
		request.method === 'POST' &&
		['/tracks/upload-urls', '/tracks'].includes(requestUrl.pathname)
	) {
		let body = '';
		request.on('data', (chunk) => {
			body += chunk;
		});
		request.on('end', () => {
			const payload = JSON.parse(body);
			response.setHeader('Content-Type', 'application/json');
			if (requestUrl.pathname === '/tracks/upload-urls') {
				assert.equal(payload.expectedAudioSizeBytes, 5);
				assert.equal(payload.expectedPictureSizeBytes, 7);
				response.end(JSON.stringify({ ...uploadReservation, bucket: 'private-bucket' }));
			} else {
				assert.deepEqual(payload.tags, ['Indie']);
				response.end(
					JSON.stringify({
						id: uploadReservation.audioIntentId,
						title: payload.title,
						audioStatus: 'Pending'
					})
				);
			}
		});

		return;
	}

	if (
		requestUrl.pathname === '/tracks' &&
		requestUrl.searchParams.get('name') === 'verified-search'
	) {
		response.setHeader('Content-Type', 'application/json');
		response.end(
			JSON.stringify({
				pageNumber: Number(requestUrl.searchParams.get('pageNumber')),
				totalItemCount: 1,
				hasNextPage: false,
				hasPreviousPage: false,
				items: [
					{
						track: {
							id: 'first',
							title: 'Verified search result',
							artist: 'API artist',
							duration: 120
						}
					}
				]
			})
		);

		return;
	}

	if (
		requestUrl.pathname === '/likes' ||
		requestUrl.pathname === '/playlists/playlist-one/tracks'
	) {
		const pageNumber = Number(requestUrl.searchParams.get('pageNumber'));
		response.setHeader('Content-Type', 'application/json');
		response.end(
			JSON.stringify({
				pageNumber,
				hasNextPage: pageNumber === 1,
				items: [
					{
						id: `track-${pageNumber}`,
						title: `Playlist track ${pageNumber}`,
						artist: 'Artist',
						duration: 120
					}
				]
			})
		);

		return;
	}

	if (requestUrl.pathname === '/likes/toggle') {
		let body = '';
		request.on('data', (chunk) => {
			body += chunk;
		});
		request.on('end', () => {
			assert.deepEqual(JSON.parse(body), { trackId: '11111111-1111-1111-1111-111111111111' });
			response.setHeader('Content-Type', 'application/json');
			response.end('false');
		});

		return;
	}

	if (
		request.url.startsWith('/tracks/first/cover') ||
		request.url.startsWith('/playlists/playlist-one/cover')
	) {
		response.setHeader('Content-Type', 'image/png');
		response.end(
			Buffer.from(
				'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aFO8AAAAASUVORK5CYII=',
				'base64'
			)
		);

		return;
	}

	if (request.url.endsWith('/listening-history')) {
		response.setHeader('Content-Type', 'application/json');
		response.end(
			JSON.stringify([
				{ id: 'first', title: 'Real API track', artist: 'API artist', duration: 120 }
			])
		);

		return;
	}

	if (request.url.endsWith('/listening-stats')) {
		response.setHeader('Content-Type', 'application/json');
		response.end(JSON.stringify({ tracksThisWeek: 2, secondsThisWeek: 120, streakDays: 1 }));

		return;
	}

	if (request.url === '/playlists/featured') {
		response.setHeader('Content-Type', 'application/json');
		response.end(
			JSON.stringify({
				playList: { ...managedPlaylist, name: 'Featured playlist', visibility: 'Public' },
				durationSeconds: 120,
				mostPlayedTracks: [
					{ id: 'first', title: 'Real API track', artist: 'API artist', duration: 120 }
				]
			})
		);

		return;
	}

	if (request.url === '/mixes') {
		response.setHeader('Content-Type', 'application/json');
		response.end('[]');

		return;
	}

	if (request.url === '/tracks/first/stream') {
		response.setHeader('Content-Type', 'application/json');
		response.end(
			JSON.stringify({
				manifestUrl: 'https://media.example/audio.m4a',
				ticket: 'temporary-stream-ticket',
				expiresInSeconds: 3600,
				listenId: request.headers.authorization ? 'listen-one' : null,
				previewDurationSeconds: request.headers.authorization ? null : 20
			})
		);

		return;
	}

	if (request.url === '/tracks/listens/listen-one/progress') {
		let body = '';
		request.on('data', (chunk) => {
			body += chunk;
		});
		request.on('end', () => {
			assert.deepEqual(JSON.parse(body), { playedSeconds: 3 });
			response.writeHead(204);
			response.end();
		});

		return;
	}

	response.setHeader('Content-Type', 'application/json');
	response.end(JSON.stringify({ items: [], totalItemCount: 0 }));
});
api.listen(0, '127.0.0.1');
await once(api, 'listening');
const secret = 'a-smoke-test-session-secret-12345678901234567890';
const codec = createSessionCodec(secret);

try {
	await withApp(
		{
			API_BASE_URL: `http://127.0.0.1:${api.address().port}`,
			ZITADEL_ISSUER: 'https://oidc.example',
			ZITADEL_CLIENT_ID: 'smoke-client',
			SESSION_SECRET: secret
		},
		async (origin) => {
			const anonymousHome = await appFetch(origin);
			assert.equal(anonymousHome.status, 200);
			const contentPolicy = anonymousHome.headers.get('content-security-policy');
			assert.match(contentPolicy, /frame-ancestors 'none'/);
			const [, nonce] = contentPolicy.match(/script-src 'self' 'nonce-([^']+)'/) ?? [];
			assert.ok(nonce, 'Scripts must be limited to this app and its own nonce.');
			assert.ok((await anonymousHome.text()).includes(`<script nonce="${nonce}">`));
			assert.equal(requests.length, 0, 'Anonymous Home must not load private collections.');
			const anonymousSearch = await appFetch(origin + '/api/search?query=verified-search');
			assert.equal(anonymousSearch.status, 200);
			const anonymousStream = await appFetch(origin + '/api/tracks/first/stream');
			assert.equal(anonymousStream.status, 200);
			const preview = await anonymousStream.json();
			assert.equal(preview.previewDurationSeconds, 20);
			assert.equal(preview.listenId, null);
			assert.ok(requests.every((request) => request.authorization === undefined));
			const beforePrivateRequests = requests.length;
			for (const path of ['/api/playback/queue', '/api/playback/events', '/api/likes']) {
				assert.equal((await appFetch(origin + path)).status, 401);
			}

			assert.equal(requests.length, beforePrivateRequests);
			requests.length = 0;
			const authenticationPage = await (await appFetch(origin + '/auth')).text();

			assert.ok(authenticationPage.includes('Sign in'));
			assert.ok(!authenticationPage.includes('mode=register'));

			const session = {
				user: { sub: '42', name: 'Alex', email: '', picture: '' },
				accessToken: 'private-smoke-token',
				idToken: 'private-identity-token',
				expiresAt: Math.floor(Date.now() / 1000) + 3600
			};
			const cookie = `${SESSION_COOKIE}=${await codec.encode(session)}`;
			const result = await appFetch(`${origin}/api/search?query=verified-search&page=2`, {
				headers: { Cookie: cookie }
			});
			assert.equal(result.status, 200);
			assert.equal((await result.json()).pageNumber, 2);
			assert.equal(result.headers.get('cache-control'), 'private, no-store');
			assert.equal(requests[0].authorization, 'Bearer private-smoke-token');
			const query = new URL(requests[0].url, 'https://api.example').searchParams;
			assert.equal(query.get('name'), 'verified-search');
			assert.equal(query.get('pageNumber'), '2');

			const stream = await appFetch(`${origin}/api/tracks/first/stream`, {
				headers: { Cookie: cookie }
			});
			assert.equal(stream.status, 200);
			assert.equal(stream.headers.get('cache-control'), 'private, no-store');
			assert.equal((await stream.json()).ticket, 'temporary-stream-ticket');
			assert.equal(requests.at(-1).authorization, 'Bearer private-smoke-token');

			const libraryHeaders = { Cookie: cookie, Origin: origin, 'Content-Type': 'application/json' };
			const musicPage = await appFetch(`${origin}/music`, { headers: libraryHeaders });
			assert.equal(musicPage.status, 200);
			assert.equal(musicPage.headers.get('cache-control'), 'private, no-store');
			const musicHtml = await musicPage.text();
			assert.ok(musicHtml.includes('Uploaded owned song'));
			assert.ok(musicHtml.includes('Queued own song'));
			// Songs the user co-authors are managed from Music too.
			assert.ok(musicHtml.includes('Associated foreign song'));
			assert.ok(!musicHtml.includes('private-smoke-token'));
			const createdPage = await appFetch(`${origin}/user/42/songs`, { headers: libraryHeaders });
			assert.equal(createdPage.status, 200);
			const createdHtml = await createdPage.text();
			assert.ok(createdHtml.includes('Actual creator'));
			assert.ok(createdHtml.includes('Uploaded owned song'));
			assert.ok(!createdHtml.includes('Queued own song'));
			assert.ok(!createdHtml.includes('Associated foreign song'));
			const playlistBody = JSON.stringify({
				name: 'Created playlist',
				description: 'Description',
				visibility: 'Private',
				pictureIntentId: null
			});
			const createUrl = `${origin}/api/playlists`;
			assert.equal(
				(
					await appFetch(createUrl, {
						method: 'POST',
						headers: { ...libraryHeaders, Origin: 'https://other.example' },
						body: playlistBody
					})
				).status,
				403
			);
			assert.equal(
				(await appFetch(createUrl, { method: 'POST', headers: libraryHeaders, body: '{}' })).status,
				400
			);
			const createdPlaylist = await appFetch(createUrl, {
				method: 'POST',
				headers: libraryHeaders,
				body: playlistBody
			});
			assert.equal(createdPlaylist.status, 200);
			assert.equal(createdPlaylist.headers.get('cache-control'), 'private, no-store');
			assert.equal((await createdPlaylist.json()).id, managedPlaylistId);
			const editUrl = `${origin}/api/playlists/${managedPlaylistId}`;
			const removeUrl = `${origin}/api/playlists/${managedPlaylistId}/tracks/66666666-6666-4666-8666-666666666666`;
			assert.equal(
				(
					await appFetch(removeUrl, {
						method: 'DELETE',
						headers: { ...libraryHeaders, Origin: 'https://other.example' }
					})
				).status,
				403
			);
			assert.equal(
				(
					await appFetch(`${origin}/api/playlists/${managedPlaylistId}/tracks/sample`, {
						method: 'DELETE',
						headers: libraryHeaders
					})
				).status,
				400
			);
			assert.equal(
				(
					await appFetch(
						`${origin}/api/playlists/55555555-5555-4555-8555-555555555555/tracks/66666666-6666-4666-8666-666666666666`,
						{ method: 'DELETE', headers: libraryHeaders }
					)
				).status,
				403
			);
			const removal = await appFetch(removeUrl, { method: 'DELETE', headers: libraryHeaders });
			assert.equal(removal.status, 204);
			assert.equal(removal.headers.get('cache-control'), 'private, no-store');
			assert.equal(await removal.text(), '');
			assert.equal(requests.at(-1).authorization, 'Bearer private-smoke-token');
			const editBody = JSON.stringify({
				name: 'Edited playlist',
				description: 'New description',
				visibility: 'Public'
			});
			assert.equal(
				(
					await appFetch(editUrl, {
						method: 'PUT',
						headers: { ...libraryHeaders, Origin: 'https://other.example' },
						body: editBody
					})
				).status,
				403
			);
			assert.equal(
				(
					await appFetch(`${origin}/api/playlists/55555555-5555-4555-8555-555555555555`, {
						method: 'PUT',
						headers: libraryHeaders,
						body: editBody
					})
				).status,
				403
			);
			assert.equal(
				(await appFetch(editUrl, { method: 'PUT', headers: libraryHeaders, body: editBody }))
					.status,
				200
			);
			for (const path of ['/library', `/playlists/${managedPlaylistId}`]) {
				const result = await appFetch(`${origin}${path}`, { headers: libraryHeaders });
				assert.equal(result.status, 200);
				const html = await result.text();
				assert.ok(html.includes('Edited playlist'));
				assert.ok(!html.includes(session.accessToken));
				assert.ok(!html.includes(session.idToken));
			}

			const uploadResponse = await appFetch(`${origin}/upload`, { headers: libraryHeaders });
			assert.equal(uploadResponse.status, 200);
			const uploadHtml = await uploadResponse.text();
			assert.ok(uploadHtml.includes('Files to upload'));
			assert.ok(uploadHtml.includes('aria-label="Choose songs"'));
			assert.ok(!uploadHtml.includes(session.accessToken));
			const reservationBody = JSON.stringify({
				audioFileType: 'wav',
				audioContentType: 'audio/wav',
				expectedAudioSizeBytes: 5,
				pictureFileType: 'png',
				pictureContentType: 'image/png',
				expectedPictureSizeBytes: 7
			});
			assert.equal(
				(
					await appFetch(`${origin}/api/uploads/reserve`, {
						method: 'POST',
						headers: { ...libraryHeaders, Origin: 'https://other.example' },
						body: reservationBody
					})
				).status,
				403
			);
			assert.equal(
				(
					await appFetch(`${origin}/api/uploads/reserve`, {
						method: 'POST',
						headers: libraryHeaders,
						body: '{}'
					})
				).status,
				400
			);
			assert.equal(
				(
					await appFetch(`${origin}/api/uploads/update`, {
						method: 'POST',
						headers: libraryHeaders,
						body: '{}'
					})
				).status,
				404
			);
			const reservedUpload = await appFetch(`${origin}/api/uploads/reserve`, {
				method: 'POST',
				headers: libraryHeaders,
				body: reservationBody
			});
			assert.equal(reservedUpload.status, 200);
			assert.equal(reservedUpload.headers.get('cache-control'), 'private, no-store');
			assert.deepEqual(await reservedUpload.json(), uploadReservation);
			assert.equal(requests.at(-1).authorization, 'Bearer private-smoke-token');
			const confirmedUpload = await appFetch(`${origin}/api/uploads/confirm`, {
				method: 'POST',
				headers: libraryHeaders,
				body: JSON.stringify({
					title: 'Uploaded song',
					tags: ['Indie'],
					isExplicit: true,
					audioIntentId: uploadReservation.audioIntentId,
					pictureIntentId: uploadReservation.pictureIntentId
				})
			});
			assert.equal(confirmedUpload.status, 200);
			assert.equal((await confirmedUpload.json()).audioStatus, 'Pending');
			assert.equal(requests.at(-1).authorization, 'Bearer private-smoke-token');
			const searchResponse = await appFetch(
				`${origin}/api/search?query=verified-search&category=songs`,
				{
					headers: libraryHeaders
				}
			);
			assert.equal(searchResponse.status, 200);
			assert.equal(searchResponse.headers.get('cache-control'), 'private, no-store');
			assert.equal((await searchResponse.json()).tracks[0].title, 'Verified search result');
			assert.equal(requests.at(-1).authorization, 'Bearer private-smoke-token');
			assert.equal(
				(
					await appFetch(`${origin}/api/search?query=verified-search&page=-1`, {
						headers: libraryHeaders
					})
				).status,
				400
			);
			const searchHtml = await (
				await appFetch(`${origin}/search?query=verified-search&category=songs`, {
					headers: libraryHeaders
				})
			).text();
			assert.ok(searchHtml.includes('Verified search result'));
			// The Search title names the query; the songs results keep their accessible region.
			assert.ok(searchHtml.includes('<title>“verified-search” - Search - Musify</title>'));
			assert.ok(searchHtml.includes('aria-label="Song results"'));
			assert.ok(!searchHtml.includes('Midnight Rain'));
			assert.ok(!searchHtml.includes(session.accessToken));
			const favorites = await appFetch(`${origin}/api/likes`, { headers: libraryHeaders });
			assert.equal(favorites.status, 200);
			assert.equal(favorites.headers.get('cache-control'), 'private, no-store');
			assert.deepEqual(await favorites.json(), ['track-1', 'track-2']);
			const playlistTracks = await appFetch(`${origin}/api/playlists/playlist-one/tracks`, {
				headers: libraryHeaders
			});
			assert.equal(playlistTracks.status, 200);
			assert.equal(playlistTracks.headers.get('cache-control'), 'private, no-store');
			assert.deepEqual(
				(await playlistTracks.json()).map((track) => track.id),
				['track-1', 'track-2']
			);
			assert.equal(requests.at(-1).authorization, 'Bearer private-smoke-token');
			const toggleUrl = `${origin}/api/likes/toggle`;
			const toggleBody = JSON.stringify({ trackId: '11111111-1111-1111-1111-111111111111' });
			assert.equal(
				(
					await appFetch(toggleUrl, {
						method: 'POST',
						headers: { ...libraryHeaders, Origin: 'https://other.example' },
						body: toggleBody
					})
				).status,
				403
			);
			assert.equal(
				(
					await appFetch(toggleUrl, {
						method: 'POST',
						headers: libraryHeaders,
						body: JSON.stringify({ trackId: 'sample' })
					})
				).status,
				400
			);
			const toggle = await appFetch(toggleUrl, {
				method: 'POST',
				headers: libraryHeaders,
				body: toggleBody
			});
			assert.equal(toggle.status, 200);
			assert.equal(toggle.headers.get('cache-control'), 'private, no-store');
			assert.equal(await toggle.json(), false);
			assert.equal(requests.at(-1).authorization, 'Bearer private-smoke-token');

			const progressUrl = `${origin}/api/listens/listen-one/progress`;
			const progressHeaders = {
				Cookie: cookie,
				Origin: origin,
				'Content-Type': 'application/json'
			};
			assert.equal(
				(
					await appFetch(progressUrl, {
						method: 'PUT',
						headers: { ...progressHeaders, Origin: 'https://other.example' },
						body: JSON.stringify({ playedSeconds: 3 })
					})
				).status,
				403
			);
			assert.equal(
				(
					await appFetch(progressUrl, {
						method: 'PUT',
						headers: progressHeaders,
						body: JSON.stringify({ playedSeconds: -1 })
					})
				).status,
				400
			);
			const progress = await appFetch(progressUrl, {
				method: 'PUT',
				headers: progressHeaders,
				body: JSON.stringify({ playedSeconds: 3 })
			});
			assert.equal(progress.status, 204);
			assert.equal(progress.headers.get('cache-control'), 'private, no-store');
			assert.equal(requests.at(-1).authorization, 'Bearer private-smoke-token');

			const homeResponse = await appFetch(origin, { headers: { Cookie: cookie } });
			assert.equal(homeResponse.status, 200);
			assert.equal(homeResponse.headers.get('cache-control'), 'private, no-store');
			const html = await homeResponse.text();
			assert.ok(html.includes('Real API track'));
			assert.ok(html.includes('Featured playlist'));
			assert.ok(html.includes('/api/tracks/first/cover?size=medium'));
			assert.ok(!html.includes('Late Night Drive'));
			assert.ok(!html.includes('Midnight City'));
			assert.ok(!html.includes(session.accessToken));
			assert.ok(!html.includes(session.idToken));
			const artwork = await appFetch(`${origin}/api/tracks/first/cover?size=small`, {
				headers: { Cookie: cookie }
			});
			assert.equal(artwork.status, 200);
			assert.equal(artwork.headers.get('content-type'), 'image/png');
			assert.equal(
				artwork.headers.get('cache-control'),
				'private, max-age=300, stale-while-revalidate=86400'
			);
			const unchangedArtwork = await appFetch(`${origin}/api/tracks/first/cover?size=small`, {
				headers: { Cookie: cookie, 'If-None-Match': artwork.headers.get('etag') }
			});
			assert.equal(unchangedArtwork.status, 304);
			assert.equal(await unchangedArtwork.text(), '');
			assert.ok((await artwork.arrayBuffer()).byteLength > 0);
			assert.equal(requests.at(-1).authorization, 'Bearer private-smoke-token');
			const damaged = await appFetch(`${origin}/api/search?query=verified-search`, {
				headers: { Cookie: `${SESSION_COOKIE}=invalid-cookie` }
			});
			assert.equal(damaged.status, 200);
			assert.equal(requests.at(-1).authorization, undefined);
			assert.ok(damaged.headers.get('set-cookie')?.includes(SESSION_COOKIE));
			const expired = await codec.encode({ ...session, expiresAt: 0 });
			assert.equal(
				(
					await appFetch(`${origin}/api/playback/queue`, {
						headers: { Cookie: `${SESSION_COOKIE}=${expired}` }
					})
				).status,
				401
			);
		}
	);
} finally {
	await new Promise((resolve) => api.close(resolve));
}

console.log(
	'Smoke test passed: startup, unconfigured OIDC, permissions, cookies, and BFF with a simulated API.'
);
