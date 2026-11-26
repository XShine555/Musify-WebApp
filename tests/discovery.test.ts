import { describe, expect, it } from 'vitest';

import { createTypedApiClient } from '#lib/server/api-client';
import { loadExplore } from '#lib/server/explore';
import { createAlbumWithTracks, loadUserAlbums } from '#lib/server/albums';
import { loadProfile, setFollowing } from '#lib/server/profile';
import { loadDiscoverySearch } from '#lib/server/discovery-search';
import { loadSearchPage, readSearchParameters } from '#lib/server/search';
import { saveAlbum } from '#lib/albums/save.ts';
import { parseSearchPage } from '#lib/data/search';

const ownerId = '9007199254740993';
const albumId = '11111111-1111-4111-8111-111111111111';
const trackId = '22222222-2222-4222-8222-222222222222';
const intentId = '33333333-3333-4333-8333-333333333333';
const album = { id: albumId, title: 'Created album', ownerUserId: ownerId, trackCount: 1 };
const track = {
	id: trackId,
	title: 'Indie song',
	artist: 'Creator',
	ownerUserId: ownerId,
	duration: 120,
	tags: ['Indie'],
	audioStatus: 'Completed',
	isExplicit: false,
	coauthors: [],
	coauthorInvites: []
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
	it('preserves populated genre order and uses private requests', async () => {
		const genres = await loadExplore(
			client((request) => {
				expect(request.cache).toBe('no-store');
				expect(request.headers.get('authorization')).toBe('Bearer private-token');

				return Response.json([
					{ genre: 'Indie', trackCount: 8 },
					{ genre: 'RnB', trackCount: 3 }
				]);
			})
		);
		expect(genres.map((item) => item.label)).toEqual(['Indie', 'R&B']);
		await expect(
			loadExplore(client(() => Response.json([{ genre: 'Invented', trackCount: 1 }])))
		).rejects.toMatchObject({ status: 502 });
	});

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
		expect(parseSearchPage(results).tracks[1].playbackAvailable).toBe(false);
		expect(() =>
			parseSearchPage({
				...results,
				tracks: [{ ...results.tracks[1], playbackAvailable: 'false' }]
			})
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
			ownerId,
			'Creator'
		);
		expect(albums).toHaveLength(2);
		await expect(
			loadUserAlbums(
				client(() => Response.json(page([{ ...album, ownerUserId: '42' }]))),
				ownerId,
				'Creator'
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

	it('filters other profiles to public playlists before reading memberships', async () => {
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

	it('uses explicit follow and unfollow operations and refuses self-follow', async () => {
		const methods: string[] = [];
		const api = client((request) => {
			methods.push(request.method);

			return new Response(null, { status: 204 });
		});
		await setFollowing(api, '42', ownerId, true);
		await setFollowing(api, '42', ownerId, false);
		expect(methods).toEqual(['POST', 'DELETE']);
		await expect(setFollowing(api, ownerId, ownerId, true)).rejects.toMatchObject({ status: 400 });
		expect(methods).toHaveLength(2);
	});

	it('filters private playlists and uses the first returned song as the search top result', async () => {
		const api = client((request) => {
			const path = new URL(request.url).pathname;
			if (path === '/tracks') {
				return Response.json(page([{ track }]));
			}

			if (path === '/albums') {
				return Response.json(page([album]));
			}

			if (path === '/users') {
				return Response.json(page([{ id: ownerId, name: 'Creator' }]));
			}

			if (path === '/playlists') {
				return Response.json(page([{ visibility: 'Private', name: 'Secret' }]));
			}

			throw new Error('Unexpected request.');
		});
		const results = await loadDiscoverySearch(api, 'Secret');
		expect(results.playlists).toEqual([]);
		expect(results.users).toEqual([{ id: ownerId, name: 'Creator', subtitle: '' }]);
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
			saveAlbum(
				request,
				{ title: 'Album', description: '', cover: new File(['cover'], 'cover.png'), trackIds: [] },
				new AbortController().signal
			)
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
