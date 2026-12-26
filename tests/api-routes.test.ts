import { afterEach, describe, expect, it, vi } from 'vitest';

import { load as loadHome } from '#routes/(app)/+page.server.ts';
import { load as loadSearch } from '#routes/(app)/search/+page.server.ts';
import { load as loadCreatedSongs } from '#routes/(app)/user/[id]/songs/+page.server.ts';
import { load as loadLayout } from '#routes/(app)/+layout.server.ts';
import { GET as getLikes } from '#routes/api/likes/+server.ts';
import { POST as toggleLike } from '#routes/api/likes/toggle/+server.ts';
import { PUT as recordProgress } from '#routes/api/listens/[id]/progress/+server.ts';
import { POST as createPlaylist } from '#routes/api/playlists/+server.ts';
import { PUT as changePlaylist } from '#routes/api/playlists/[id]/+server.ts';
import { GET as getPlaylistTracks } from '#routes/api/playlists/[id]/tracks/+server.ts';
import { DELETE as removePlaylistTrack } from '#routes/api/playlists/[id]/tracks/[trackId]/+server.ts';
import { GET as search } from '#routes/api/search/+server.ts';
import { GET as getTrackCover } from '#routes/api/tracks/[id]/cover/+server.ts';
import { GET as getTrackStream } from '#routes/api/tracks/[id]/stream/+server.ts';
import { POST as upload } from '#routes/api/uploads/[operation]/+server.ts';
import {
	ACCESS_TOKEN,
	createEvent,
	respond,
	sendToRoute,
	USER
} from '#tests/support/server-events';

const environment = vi.hoisted(() => ({
	API_BASE_URL: 'https://api.example' as string | undefined
}));

vi.mock('$app/env', () => ({ dev: false }));
vi.mock('$app/env/private', () => environment);

const PLAYLIST_ID = '11111111-1111-4111-8111-111111111111';
const TRACK_ID = '22222222-2222-4222-8222-222222222222';
const INTENT_ID = '33333333-3333-4333-8333-333333333333';
const PLAYLIST = {
	id: PLAYLIST_ID,
	name: 'Night drive',
	ownerName: 'Alex',
	description: 'Real description',
	visibility: 'Private',
	updatedAt: '2026-10-09T10:00:00Z',
	role: 'Owner',
	trackCount: 0,
	coverTrackIds: []
};
const PLAYLIST_DETAILS = { name: 'Night drive', description: null, visibility: 'Private' };

function expectPrivate(response: Response) {
	expect(response.headers.get('cache-control')).toBe('private, no-store');
}

function expectSentWithSession(requests: readonly Request[]) {
	expect(requests.length).toBeGreaterThan(0);

	for (const request of requests) {
		expect(request.headers.get('authorization')).toBe(`Bearer ${ACCESS_TOKEN}`);
	}
}

afterEach(() => {
	environment.API_BASE_URL = 'https://api.example';
});

describe('Playlist routes', () => {
	const creation = {
		path: '/api/playlists',
		method: 'POST',
		body: { ...PLAYLIST_DETAILS, pictureIntentId: null }
	};
	const change = {
		path: `/api/playlists/${PLAYLIST_ID}`,
		method: 'PUT',
		params: { id: PLAYLIST_ID },
		body: PLAYLIST_DETAILS
	};
	const removal = {
		path: `/api/playlists/${PLAYLIST_ID}/tracks/${TRACK_ID}`,
		method: 'DELETE',
		params: { id: PLAYLIST_ID, trackId: TRACK_ID }
	};

	it.each([
		['creates', createPlaylist, creation],
		['changes', changePlaylist, change]
	])('%s a playlist for the signed-in user', async (_description, handler, request) => {
		const { response, upstreamRequests } = await sendToRoute(handler, request, () =>
			Response.json(PLAYLIST)
		);

		expect(response.status).toBe(200);
		expectPrivate(response);
		expect(await response.json()).toMatchObject({ id: PLAYLIST_ID });
		expectSentWithSession(upstreamRequests);
	});

	it.each([
		['creates', createPlaylist, creation],
		['changes', changePlaylist, change]
	])('refuses invalid details before it %s a playlist', async (_description, handler, request) => {
		for (const body of [{}, '{', { ...request.body, name: ' ' }]) {
			const { response, upstreamRequests } = await sendToRoute(handler, { ...request, body });

			expect(response.status).toBe(400);
			expect(upstreamRequests).toEqual([]);
		}
	});

	it('removes a song and answers without content', async () => {
		const { response, upstreamRequests } = await sendToRoute(removePlaylistTrack, removal);

		expect(response.status).toBe(204);
		expectPrivate(response);
		expect(await response.text()).toBe('');
		expectSentWithSession(upstreamRequests);
	});

	it('refuses to remove a song whose id is not valid', async () => {
		const { response, upstreamRequests } = await sendToRoute(removePlaylistTrack, {
			...removal,
			params: { id: PLAYLIST_ID, trackId: 'sample' }
		});

		expect(response.status).toBe(400);
		expect(upstreamRequests).toEqual([]);
	});

	it.each([
		['a change', changePlaylist, change],
		['a removal', removePlaylistTrack, removal]
	])(
		'passes on the refusal of %s to the playlist of another user',
		async (_name, handler, request) => {
			const { response } = await sendToRoute(
				handler,
				request,
				() => new Response(null, { status: 403 })
			);

			expect(response.status).toBe(403);
		}
	);

	it('lists the songs of every page', async () => {
		const { response, upstreamRequests } = await sendToRoute(
			getPlaylistTracks,
			{ path: `/api/playlists/${PLAYLIST_ID}/tracks`, params: { id: PLAYLIST_ID } },
			answerTwoPages
		);

		expect(response.status).toBe(200);
		expectPrivate(response);
		expect((await response.json()).map(({ id }: { id: string }) => id)).toEqual([
			'track-1',
			'track-2'
		]);
		expectSentWithSession(upstreamRequests);
	});
});

function answerTwoPages(request: Request): Response {
	const pageNumber = Number(new URL(request.url).searchParams.get('pageNumber'));

	return Response.json({
		pageNumber,
		hasNextPage: pageNumber === 1,
		items: [{ id: `track-${pageNumber}`, title: 'Song', artist: 'Ana', duration: 120 }]
	});
}

describe('Upload routes', () => {
	const files = {
		audioFileType: 'wav',
		audioContentType: 'audio/wav',
		expectedAudioSizeBytes: 5,
		pictureFileType: 'png',
		pictureContentType: 'image/png',
		expectedPictureSizeBytes: 7
	};
	const reservation = {
		audioIntentId: TRACK_ID,
		pictureIntentId: INTENT_ID,
		audioContentType: 'audio/wav',
		pictureContentType: 'image/png',
		audioUploadUrl: 'https://storage.example/audio',
		pictureUploadUrl: 'https://storage.example/picture',
		expiresInSeconds: 120
	};
	const song = {
		title: 'Uploaded song',
		tags: ['Indie'],
		isExplicit: true,
		audioIntentId: TRACK_ID,
		pictureIntentId: INTENT_ID
	};
	const createRequest = (operation: string, body: unknown) => ({
		path: `/api/uploads/${operation}`,
		method: 'POST',
		params: { operation },
		body
	});

	it('reserves the storage of both files without telling the browser more than it needs', async () => {
		const { response, upstreamRequests } = await sendToRoute(
			upload,
			createRequest('reserve', files),
			() => Response.json({ ...reservation, bucket: 'private-bucket' })
		);

		expect(response.status).toBe(200);
		expectPrivate(response);
		expect(await response.json()).toEqual(reservation);
		expect(await upstreamRequests[0].json()).toEqual(files);
		expectSentWithSession(upstreamRequests);
	});

	it('creates the song once its files are uploaded', async () => {
		const { response, upstreamRequests } = await sendToRoute(
			upload,
			createRequest('confirm', song),
			(request) =>
				Response.json(
					request.method === 'GET'
						? [{ genre: 'Indie', incompatibleWith: [] }]
						: { id: TRACK_ID, title: song.title, audioStatus: 'Pending' }
				)
		);

		expect(response.status).toBe(200);
		expect(await response.json()).toMatchObject({ audioStatus: 'Pending' });
		expect(await upstreamRequests[1].json()).toMatchObject({ tags: ['Indie'] });
		expectSentWithSession(upstreamRequests);
	});

	it.each([
		['reserve', 400],
		['confirm', 400],
		['update', 404]
	])('refuses an empty %s request with %i', async (operation, status) => {
		const { response, upstreamRequests } = await sendToRoute(upload, createRequest(operation, {}));

		expect(response.status).toBe(status);
		expect(upstreamRequests).toEqual([]);
	});
});

describe('Favorite routes', () => {
	const toggle = { path: '/api/likes/toggle', method: 'POST', body: { trackId: TRACK_ID } };

	it('lists the songs of every page', async () => {
		const { response, upstreamRequests } = await sendToRoute(
			getLikes,
			{ path: '/api/likes' },
			answerTwoPages
		);

		expect(response.status).toBe(200);
		expectPrivate(response);
		expect(await response.json()).toEqual(['track-1', 'track-2']);
		expectSentWithSession(upstreamRequests);
	});

	it('answers whether the song is a favorite now', async () => {
		const { response, upstreamRequests } = await sendToRoute(toggleLike, toggle, () =>
			Response.json(false)
		);

		expect(response.status).toBe(200);
		expectPrivate(response);
		expect(await response.json()).toBe(false);
		expect(await upstreamRequests[0].json()).toEqual({ trackId: TRACK_ID });
		expectSentWithSession(upstreamRequests);
	});

	it.each([{}, { trackId: 'sample' }, []])('refuses the invalid request %j', async (body) => {
		const { response, upstreamRequests } = await sendToRoute(toggleLike, { ...toggle, body });

		expect(response.status).toBe(400);
		expect(upstreamRequests).toEqual([]);
	});
});

describe('Listening progress route', () => {
	const progress = {
		path: '/api/listens/listen-one/progress',
		method: 'PUT',
		params: { id: 'listen-one' },
		body: { playedSeconds: 3 }
	};

	it('records the seconds that were played', async () => {
		const { response, upstreamRequests } = await sendToRoute(recordProgress, progress);

		expect(response.status).toBe(204);
		expectPrivate(response);
		expect(upstreamRequests[0].url).toBe('https://api.example/tracks/listens/listen-one/progress');
		expect(await upstreamRequests[0].json()).toEqual({ playedSeconds: 3 });
		expectSentWithSession(upstreamRequests);
	});

	it.each([{ playedSeconds: -1 }, { playedSeconds: '3' }, {}, null])(
		'refuses the invalid progress %j',
		async (body) => {
			const { response, upstreamRequests } = await sendToRoute(recordProgress, {
				...progress,
				body
			});

			expect(response.status).toBe(400);
			expect(upstreamRequests).toEqual([]);
		}
	);
});

describe('Search route', () => {
	const answerSearch = (request: Request) =>
		Response.json({
			pageNumber: Number(new URL(request.url).searchParams.get('pageNumber')),
			totalItemCount: 25,
			hasNextPage: false,
			hasPreviousPage: true,
			items: [
				{ track: { id: TRACK_ID, title: 'Found song', artist: 'Ana', duration: 120, albums: [] } }
			]
		});

	it.each(['member', 'anonymous'] as const)('answers the asked page to a %s', async (visitor) => {
		const { response, upstreamRequests } = await sendToRoute(
			search,
			{ path: '/api/search?query=indie%20%26%20soul&category=songs&page=2', visitor },
			answerSearch
		);
		const { searchParams } = new URL(upstreamRequests[0].url);

		expect(response.status).toBe(200);
		expectPrivate(response);
		expect(await response.json()).toMatchObject({
			pageNumber: 2,
			tracks: [{ title: 'Found song' }]
		});
		expect(searchParams.get('name')).toBe('indie & soul');
		expect(searchParams.get('pageNumber')).toBe('2');
		expect(upstreamRequests[0].headers.get('authorization')).toBe(
			visitor === 'member' ? `Bearer ${ACCESS_TOKEN}` : null
		);
	});

	it('refuses an invalid page', async () => {
		const { response, upstreamRequests } = await sendToRoute(search, {
			path: '/api/search?query=indie&page=-1'
		});

		expect(response.status).toBe(400);
		expect(upstreamRequests).toEqual([]);
	});
});

describe('Page data', () => {
	it('shows Home to a signed-out visitor without asking for private collections', async () => {
		const { result, upstreamRequests } = await sendToRoute(loadHome, {
			path: '/',
			visitor: 'anonymous'
		});

		expect(result).toMatchObject({ home: { recentTracks: [], playlists: [], featured: null } });
		expect(upstreamRequests).toEqual([]);
	});

	it('asks for the listening data of the signed-in user with their session', async () => {
		const { result, upstreamRequests } = await sendToRoute(
			loadHome,
			{ path: '/' },
			() => new Response(null, { status: 503 })
		);
		await Promise.allSettled(Object.values(result ?? {}));

		expect(
			upstreamRequests
				.map((request) => new URL(request.url).pathname)
				.filter((pathname) => pathname.includes('/listening-'))
				.sort()
		).toEqual([`/users/${USER.sub}/listening-history`, `/users/${USER.sub}/listening-stats`]);
		expectSentWithSession(upstreamRequests);
	});

	it('keeps every page of the app out of shared caches', async () => {
		const event = createEvent({ path: '/', visitor: 'anonymous' });
		const setHeaders = vi.spyOn(event, 'setHeaders');

		await respond(loadLayout, event);

		expect(setHeaders).toHaveBeenCalledWith({ 'Cache-Control': 'private, no-store' });
	});
});

describe('Without the address of the API', () => {
	it.each([
		['/api/search?query=song', search],
		['/api/playlists/playlist-one/tracks', getPlaylistTracks],
		['/api/tracks/first/stream', getTrackStream],
		['/api/tracks/first/cover', getTrackCover],
		['/search?query=song', loadSearch],
		['/user/42/songs', loadCreatedSongs]
	])('%s answers 503', async (path, handler) => {
		environment.API_BASE_URL = undefined;

		const { response } = await sendToRoute(handler, {
			path,
			params: { id: 'first' },
			visitor: 'anonymous'
		});

		expect(response.status).toBe(503);
	});
});
