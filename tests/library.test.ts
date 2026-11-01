import { describe, expect, it } from 'vitest';

import { createTypedApiClient } from '../src/lib/server/api-client';
import { loadLikedTrackIds, loadLikedTracks, loadPlaylistTracks } from '../src/lib/server/library';
import { LibraryController, type LibraryState } from '../src/lib/player/library';

const track = { id: 'track-one', title: 'Track one', artist: 'Artist', durationSeconds: 120 };

describe('Library API coordination', () => {
	it('loads complete favorite tracks without inventing unavailable metadata', async () => {
		const api = createTypedApiClient({
			baseUrl: 'https://api.example',
			fetch: async (input) => {
				const pageNumber = Number(new URL((input as Request).url).searchParams.get('pageNumber'));

				return Response.json({
					pageNumber,
					hasNextPage: pageNumber === 1,
					items: [
						{
							id: `favorite-${pageNumber}`,
							title: `Favorite ${pageNumber}`,
							artist: null,
							duration: '90',
							createdAt: '2026-10-01'
						}
					]
				});
			}
		});
		const tracks = await loadLikedTracks(api);

		expect(tracks.map((track) => track.id)).toEqual(['favorite-1', 'favorite-2']);
		expect(
			tracks.every(
				(track) => track.durationSeconds === 90 && !('addedAt' in track) && !('album' in track)
			)
		).toBe(true);
	});

	it('rejects invalid favorites instead of publishing fabricated display data', async () => {
		const api = createTypedApiClient({
			baseUrl: 'https://api.example',
			fetch: async () =>
				Response.json({
					pageNumber: 1,
					hasNextPage: false,
					items: [{ id: 'first', duration: 'unknown' }]
				})
		});

		await expect(loadLikedTracks(api)).rejects.toMatchObject({ status: 502 });
	});

	it('collects every page with private credentials and preserves playlist order', async () => {
		const requests: Request[] = [];
		const api = createTypedApiClient({
			baseUrl: 'https://api.example',
			accessToken: 'private-token',
			fetch: async (input) => {
				const request = input as Request;
				requests.push(request);
				const pageNumber = Number(new URL(request.url).searchParams.get('pageNumber'));

				return Response.json({
					pageNumber,
					hasNextPage: pageNumber === 1,
					items: [
						{
							id: `track-${pageNumber}`,
							title: `Track ${pageNumber}`,
							artist: 'Artist',
							duration: '120'
						}
					]
				});
			}
		});

		expect(await loadLikedTrackIds(api)).toEqual(['track-1', 'track-2']);
		expect((await loadPlaylistTracks(api, 'playlist-one')).map((item) => item.id)).toEqual([
			'track-1',
			'track-2'
		]);
		expect(requests).toHaveLength(4);
		expect(
			requests.every(
				(request) =>
					request.cache === 'no-store' &&
					request.headers.get('authorization') === 'Bearer private-token'
			)
		).toBe(true);
	});

	it('rejects broken pagination and preserves later-page failures instead of returning a partial queue', async () => {
		const invalidApi = createTypedApiClient({
			baseUrl: 'https://api.example',
			fetch: async () => Response.json({ pageNumber: 1, items: [], hasNextPage: true })
		});
		await expect(loadLikedTrackIds(invalidApi)).rejects.toMatchObject({ status: 502 });

		const failingApi = createTypedApiClient({
			baseUrl: 'https://api.example',
			fetch: async (input) => {
				const pageNumber = new URL((input as Request).url).searchParams.get('pageNumber');

				return pageNumber === '1'
					? Response.json({ pageNumber: 1, hasNextPage: true, items: [{ id: 'first' }] })
					: Response.json({ error: 'Unavailable' }, { status: 503 });
			}
		});
		await expect(loadLikedTrackIds(failingApi)).rejects.toMatchObject({ status: 503 });
	});
});

describe('Library browser coordination', () => {
	it('locks duplicate toggles and applies the returned state to the original track', async () => {
		let completeToggle: (response: Response) => void = () => {};
		let mutations = 0;
		const library = new LibraryController(
			async (input) => {
				if (input === '/api/likes') {
					return Response.json([]);
				}
				mutations += 1;

				return new Promise<Response>((resolve) => {
					completeToggle = resolve;
				});
			},
			() => {}
		);
		let state: LibraryState | null = null;
		library.subscribe((snapshot) => {
			state = snapshot;
		});
		await library.refreshFavorites();
		const pending = library.toggleLike('first');
		await library.toggleLike('first');
		expect(mutations).toBe(1);
		completeToggle(Response.json(true));
		await pending;
		expect(state).toMatchObject({ likedTrackIds: ['first'], pendingLikeId: null });
	});

	it('reconciles an ambiguous committed toggle through GET without repeating POST', async () => {
		let isLiked = false;
		let mutations = 0;
		const library = new LibraryController(
			async (input) => {
				if (input === '/api/likes') {
					return Response.json(isLiked ? ['first'] : []);
				}
				isLiked = true;
				mutations += 1;
				throw new Error('Response lost after commit.');
			},
			() => {}
		);
		let state: LibraryState | null = null;
		library.subscribe((snapshot) => {
			state = snapshot;
		});
		await library.refreshFavorites();
		await library.toggleLike('first');
		expect(mutations).toBe(1);
		expect(state).toMatchObject({ likedTrackIds: ['first'], pendingLikeId: null });
	});

	it('ignores an older playlist response after another queue is selected', async () => {
		let completeRequest: (response: Response) => void = () => {};
		const queues: unknown[] = [];
		const library = new LibraryController(
			async () =>
				new Promise<Response>((resolve) => {
					completeRequest = resolve;
				}),
			(tracks) => {
				queues.push(tracks);
			}
		);
		const pending = library.playPlaylist('old');
		library.cancelPlaylist();
		completeRequest(Response.json([track]));
		await pending;
		expect(queues).toEqual([]);
	});

	it('plays complete queues but preserves playback on empty playlists and failures', async () => {
		const queues: unknown[] = [];
		const library = new LibraryController(
			async (input) => {
				if (String(input).includes('/empty/')) {
					return Response.json([]);
				}
				if (String(input).includes('/failed/')) {
					return new Response(null, { status: 503 });
				}

				return Response.json([track, { ...track, id: 'track-two' }]);
			},
			(tracks) => {
				queues.push(tracks);
			}
		);
		let state: LibraryState | null = null;
		library.subscribe((snapshot) => {
			state = snapshot;
		});
		await library.playPlaylist('complete');
		await library.playPlaylist('empty');
		expect(state).toMatchObject({ error: 'empty-playlist', pendingPlaylistId: null });
		await library.playPlaylist('failed');
		expect(state).toMatchObject({ error: 'playlist', pendingPlaylistId: null });
		expect(queues).toHaveLength(1);
		expect(queues[0]).toHaveLength(2);
		library.dispose();
	});
});
