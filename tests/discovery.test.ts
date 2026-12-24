import { describe, expect, it } from 'vitest';

import { createTypedApiClient } from '#lib/server/api-client';
import { changeAlbumWithTracks, createAlbumWithTracks, loadUserAlbums } from '#lib/server/albums';
import { loadProfile, setFollowing } from '#lib/server/profile';
import { loadDiscoverySearch, loadSearchResults } from '#lib/server/discovery-search';
import { loadSearchPage, readSearchParameters } from '#lib/server/search';
import { saveAlbumDraft } from '#lib/albums/save';
import { parseSearchPage } from '#lib/data/search';
import { isCatalogTrack } from '#lib/data/tracks';

const TRACK_PAGE_OPTIONS = { itemsKey: 'tracks', isItem: isCatalogTrack };

const ownerId = '9007199254740993';
const albumId = '11111111-1111-4111-8111-111111111111';
const trackId = '22222222-2222-4222-8222-222222222222';
const intentId = '33333333-3333-4333-8333-333333333333';
const album = {
	id: albumId,
	title: 'Created album',
	ownerUserId: ownerId,
	ownerName: 'Creator',
	trackCount: 1
};
const user = { id: ownerId, name: 'Creator', followersCount: 2 };
const playlist = {
	id: intentId,
	name: 'Night playlist',
	ownerName: 'Ana',
	description: null,
	visibility: 'Public',
	updatedAt: '2026-10-09T00:00:00Z',
	trackCount: 3,
	coverTrackIds: [],
	role: 'None'
};
const track = {
	id: trackId,
	title: 'Indie song',
	artist: 'Creator',
	ownerUserId: ownerId,
	duration: 120,
	tags: ['Indie'],
	audioStatus: 'Completed',
	isExplicit: false,
	coAuthors: [],
	role: 'Owner'
};

function client(handler: (request: Request) => Promise<Response> | Response) {
	return createTypedApiClient({
		baseUrl: 'https://api.example',
		accessToken: 'private-token',
		fetch: (input) => Promise.resolve(handler(input as Request))
	});
}

function page(items: unknown[]) {
	return {
		items,
		pageNumber: 1,
		totalItemCount: items.length,
		hasNextPage: false,
		hasPreviousPage: false
	};
}

describe('Discovery and album creation', () => {
	it('passes validated genre filters and disables unprocessed search results', async () => {
		expect(readSearchParameters(new URL('https://app.example/search?genre=Indie')).genre).toBe(
			'Indie'
		);
		expect(() =>
			readSearchParameters(new URL('https://app.example/search?genre=DreamPop'))
		).toThrow();
		const results = await loadSearchPage({
			api: client((request) => {
				expect(new URL(request.url).searchParams.get('genre')).toBe('Indie');

				return Response.json(
					page([{ track }, { track: { ...track, id: 'pending', audioStatus: 'Pending' } }])
				);
			}),
			genre: 'Indie',
			query: '',
			pageNumber: 1
		});
		expect(results.tracks.map((item) => item.playbackAvailable)).toEqual([true, false]);
		expect(parseSearchPage(results, TRACK_PAGE_OPTIONS).items[1].playbackAvailable).toBe(false);
		expect(() =>
			parseSearchPage(
				{
					...results,
					tracks: [{ ...results.tracks[1], playbackAvailable: 'false' }]
				},
				TRACK_PAGE_OPTIONS
			)
		).toThrow('Invalid search page response.');
	});

	it('collects owned albums across pages and rejects foreign owners', async () => {
		const albums = await loadUserAlbums(
			client((request) => {
				const pageNumber = Number(new URL(request.url).searchParams.get('pageNumber'));

				return Response.json({
					items: [{ ...album, id: pageNumber === 1 ? albumId : intentId }],
					pageNumber,
					hasNextPage: pageNumber === 1
				});
			}),
			{ userId: ownerId }
		);
		expect(albums).toHaveLength(2);
		await expect(
			loadUserAlbums(
				client(() => Response.json(page([{ ...album, ownerUserId: '42' }]))),
				{ userId: ownerId }
			)
		).rejects.toMatchObject({ status: 502 });
	});

	it('rejects foreign and unprocessed album songs before creating an album', async () => {
		for (const song of [
			{ ...track, ownerUserId: '42' },
			{ ...track, audioStatus: 'Pending' }
		]) {
			const requests: string[] = [];
			const api = client((request) => {
				requests.push(request.method);

				return Response.json(page([song]));
			});
			await expect(
				createAlbumWithTracks(api, ownerId, {
					title: 'Album',
					description: null,
					pictureIntentId: intentId,
					trackIds: [trackId]
				})
			).rejects.toMatchObject({ status: 403 });
			expect(requests).toEqual(['GET']);
		}
	});

	it('creates once and reports partial membership failure with the known album ID', async () => {
		const operations: string[] = [];
		const api = client((request) => {
			const path = new URL(request.url).pathname;
			operations.push(request.method + ' ' + path);
			if (path.startsWith('/tracks/users/')) {
				return Response.json(page([track]));
			}

			if (path === '/albums') {
				return Response.json(album, { status: 201 });
			}

			return Response.json({}, { status: 503 });
		});
		const result = await createAlbumWithTracks(api, ownerId, {
			title: 'Album',
			description: null,
			pictureIntentId: intentId,
			trackIds: [trackId]
		});
		expect(result).toEqual({ albumId, failedTrackIds: [trackId] });
		expect(operations.filter((operation) => operation === 'POST /albums')).toHaveLength(1);
	});

	it('changes the details of an album and only the songs that differ', async () => {
		const keptId = '44444444-4444-4444-8444-444444444444';
		const removedId = '55555555-5555-4555-8555-555555555555';
		const operations: string[] = [];
		let details: unknown;
		const api = client(async (request) => {
			const { pathname } = new URL(request.url);

			if (request.method === 'GET') {
				if (pathname === `/albums/${albumId}`) {
					return Response.json({ ...album, releaseYear: 1999 });
				}

				return Response.json(
					page(
						pathname.startsWith('/tracks/users/')
							? [track]
							: [
									{ ...track, id: keptId },
									{ ...track, id: removedId }
								]
					)
				);
			}

			operations.push(`${request.method} ${pathname}`);

			if (request.method === 'PUT') {
				details = await request.json();

				return Response.json(album);
			}

			return new Response(null, { status: request.method === 'DELETE' ? 503 : 204 });
		});

		const result = await changeAlbumWithTracks(api, {
			userId: ownerId,
			albumId,
			value: { title: ' New title ', description: ' ', trackIds: [keptId, trackId] }
		});

		expect(details).toEqual({ title: 'New title', description: null, releaseYear: 1999 });
		expect(operations).toEqual([
			`PUT /albums/${albumId}`,
			`DELETE /albums/${albumId}/tracks/${removedId}`,
			`POST /albums/${albumId}/tracks/${trackId}`
		]);
		expect(result).toEqual({ albumId, failedTrackIds: [removedId] });
	});

	it('shows only public playlists on other profiles and reads one page of each list', async () => {
		const api = client((request) => {
			const url = new URL(request.url);
			if (url.pathname.endsWith('/profile')) {
				return Response.json({
					id: ownerId,
					name: 'Creator',
					followersCount: 2,
					followingCount: 3,
					isFollowing: false
				});
			}

			if (url.pathname.startsWith('/playlists/users/')) {
				expect(url.searchParams.get('onlyPublic')).toBe('true');

				return Response.json(
					page([
						{
							id: albumId,
							name: 'Private',
							description: null,
							visibility: 'Private',
							updatedAt: '2026-10-09T00:00:00Z',
							coverTrackIds: []
						}
					])
				);
			}

			if (url.pathname.startsWith('/playlists/')) {
				throw new Error('Private membership must not be read.');
			}

			return Response.json(page([]));
		});
		const profile = await loadProfile(api, ownerId, '42');
		expect(profile.playlists).toEqual([]);
		expect(profile.user.id).toBe(ownerId);
	});

	it('asks once for each category when it opens a search category', async () => {
		const requests: string[] = [];
		const api = client((request) => {
			const url = new URL(request.url);
			requests.push(`${url.pathname}?pageSize=${url.searchParams.get('pageSize')}`);
			const items = {
				'/tracks': [{ track }],
				'/albums': [{ album }],
				'/playlists': [playlist]
			}[url.pathname] ?? [user];

			return Response.json({ ...page(items), totalItemCount: 7 });
		});
		const search = { query: 'night', pageNumber: 1 };

		const songs = await loadSearchResults(api, { ...search, category: 'songs' });
		expect(requests.splice(0).sort()).toEqual([
			'/albums?pageSize=1',
			'/playlists?pageSize=1',
			'/tracks?pageSize=24',
			'/users?pageSize=1'
		]);
		expect(songs.counts).toEqual({ songs: 7, albums: 7, playlists: 7, users: 7 });
		expect(songs.search?.tracks).toHaveLength(1);

		// The genre narrows the list, so the category count needs its own request.
		await loadSearchResults(api, { ...search, category: 'songs', genre: 'Indie' });
		expect(requests.splice(0).filter((path) => path.startsWith('/tracks'))).toHaveLength(2);

		const users = await loadSearchResults(api, { ...search, category: 'users' });
		expect(requests.splice(0).sort()).toEqual([
			'/albums?pageSize=1',
			'/playlists?pageSize=1',
			'/tracks?pageSize=1',
			'/users?pageSize=24'
		]);
		expect(users).toMatchObject({ overview: null, search: null, counts: { users: 7 } });

		const playlists = await loadSearchResults(api, { ...search, category: 'playlists' });
		expect(requests.splice(0)).toContain('/playlists?pageSize=24');
		expect(playlists.playlistSearch?.playlists).toMatchObject([
			{ name: 'Night playlist', ownerName: 'Ana', trackCount: 3 }
		]);
	});

	it('uses explicit follow and unfollow operations and refuses self-follow', async () => {
		const methods: string[] = [];
		const api = client((request) => {
			methods.push(request.method);

			return new Response(null, { status: 204 });
		});
		await setFollowing(api, { viewerId: '42', userId: ownerId, following: true });
		await setFollowing(api, { viewerId: '42', userId: ownerId, following: false });
		expect(methods).toEqual(['POST', 'DELETE']);
		await expect(
			setFollowing(api, { viewerId: ownerId, userId: ownerId, following: true })
		).rejects.toMatchObject({ status: 400 });
		expect(methods).toHaveLength(2);
	});

	it('shows results of every category and the closest song as the top result', async () => {
		const api = client((request) => {
			const path = new URL(request.url).pathname;
			if (path === '/tracks') {
				return Response.json(page([{ track }]));
			}

			if (path === '/albums') {
				return Response.json(page([{ album }]));
			}

			if (path === '/users') {
				return Response.json(page([user]));
			}

			if (path === '/playlists') {
				return Response.json(page([playlist]));
			}

			throw new Error('Unexpected request.');
		});
		const results = await loadDiscoverySearch(api, 'Secret');
		expect(results.albums).toMatchObject([{ title: 'Created album', artist: 'Creator' }]);
		expect(results.playlists).toMatchObject([{ name: 'Night playlist', ownerName: 'Ana' }]);
		expect(results.users).toEqual([user]);
		expect(results.topResult).toMatchObject({
			id: trackId,
			title: 'Indie song',
			artist: 'Creator',
			durationSeconds: 120,
			playbackAvailable: true
		});
	});

	it('transfers covers without credentials and locks uncertain creation instead of retrying', async () => {
		const requests: { path: string; options?: RequestInit }[] = [];
		const request: typeof fetch = async (input, options) => {
			const path = String(input);
			requests.push({ path, options });
			if (path.includes('upload-picture')) {
				return Response.json({
					intentId,
					uploadUrl:
						'https://storage.example/cover?X-Amz-SignedHeaders=content-type%3Bif-none-match',
					contentType: 'image/png',
					expiresInSeconds: 60
				});
			}

			if (path.startsWith('https://storage.example')) {
				return new Response(null, { status: 200 });
			}

			throw new TypeError('Lost response');
		};

		await expect(
			saveAlbumDraft({
				request,
				draft: {
					title: 'Album',
					description: '',
					cover: new File(['cover'], 'cover.png'),
					trackIds: []
				},
				signal: new AbortController().signal
			})
		).rejects.toMatchObject({ isUncertain: true });
		const storage = requests[1].options;

		if (!storage) {
			throw new Error('The cover storage request was sent without options.');
		}

		expect(storage.credentials).toBe('omit');
		expect(storage.headers).toMatchObject({ 'Content-Type': 'image/png', 'If-None-Match': '*' });
		expect(requests.filter((item) => item.path === '/api/albums')).toHaveLength(1);
	});
});
