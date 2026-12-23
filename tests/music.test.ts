import { describe, expect, it } from 'vitest';

import { createTypedApiClient } from '#lib/server/api-client';
import {
	loadCreatedSongs,
	loadCompletedSongs,
	loadUserMusicPage,
	readUserMusicFilters
} from '#lib/server/music';
import {
	describeProcessingStatus,
	toTrackCoauthorMembers,
	toTrackCoauthors
} from '#lib/data/music';
import { diffCoauthors } from '#lib/tracks/coauthors';

const userId = '9007199254740993';
const song = {
	id: 'song-one',
	title: 'Tide',
	artist: 'Creator',
	ownerUserId: userId,
	duration: '120',
	tags: ['Indie'],
	audioStatus: 'Completed',
	isExplicit: false,
	coAuthors: [],
	role: 'Owner'
};

describe('Uploaded and published songs', () => {
	it.each(['2026-10-28T23:45:00Z', undefined, 'invalid-date'])(
		'preserves an available upload date without inventing a missing date (%s)',
		async (createdAt) => {
			const api = createTypedApiClient({
				baseUrl: 'https://api.example',
				fetch: async () =>
					Response.json({
						pageNumber: 1,
						hasNextPage: false,
						items: [{ ...song, createdAt }]
					})
			});

			const [track] = await loadCompletedSongs(api, userId);

			expect(track.createdAt).toBe(createdAt === '2026-10-28T23:45:00Z' ? createdAt : undefined);
		}
	);

	it('collects all pages privately, preserves large IDs and excludes songs owned by others', async () => {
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
						{ ...song, id: `owned-${pageNumber}` },
						{ ...song, id: `foreign-${pageNumber}`, ownerUserId: '42' }
					]
				});
			}
		});
		const tracks = await loadCompletedSongs(api, userId);

		expect(tracks.map((track) => track.id)).toEqual(['owned-1', 'owned-2']);
		expect(tracks[0]).toMatchObject({
			audioStatus: 'Completed',
			genres: ['Indie'],
			durationSeconds: 120
		});
		expect('album' in tracks[0]).toBe(false);
		expect(
			requests.every(
				(request) =>
					request.cache === 'no-store' &&
					request.headers.get('authorization') === 'Bearer private-token' &&
					new URL(request.url).pathname === `/tracks/users/${userId}` &&
					new URL(request.url).searchParams.get('audioStatus') === 'Completed'
			)
		).toBe(true);
	});

	it('stops reading pages once it has the songs it was asked for', async () => {
		const pages: string[] = [];
		const api = createTypedApiClient({
			baseUrl: 'https://api.example',
			fetch: async (input) => {
				const pageNumber = new URL((input as Request).url).searchParams.get('pageNumber') ?? '';
				pages.push(pageNumber);

				return Response.json({
					pageNumber: Number(pageNumber),
					hasNextPage: true,
					items: [
						{ ...song, id: `foreign-${pageNumber}`, ownerUserId: '42' },
						{ ...song, id: `first-${pageNumber}` },
						{ ...song, id: `second-${pageNumber}` }
					]
				});
			}
		});

		const tracks = await loadCompletedSongs(api, userId, { limit: 3 });

		expect(tracks.map((track) => track.id)).toEqual(['first-1', 'second-1', 'first-2']);
		expect(pages).toEqual(['1', '2']);
	});

	it('requests one filtered page and keeps co-authored songs with their owner', async () => {
		const requests: URL[] = [];
		const api = createTypedApiClient({
			baseUrl: 'https://api.example',
			fetch: async (input) => {
				requests.push(new URL((input as Request).url));

				return Response.json({
					pageNumber: 2,
					pageSize: 25,
					totalItemCount: 30,
					hasNextPage: false,
					items: [song, { ...song, id: 'foreign', ownerUserId: '42' }]
				});
			}
		});
		const filters = readUserMusicFilters(
			new URL('https://musify.example/music?q=tide&genre=Indie&status=Completed&page=2')
		);

		const page = await loadUserMusicPage(api, userId, filters);

		expect(requests).toHaveLength(1);
		expect(Object.fromEntries(requests[0]?.searchParams ?? [])).toEqual({
			pageNumber: '2',
			pageSize: '25',
			search: 'tide',
			genre: 'Indie',
			audioStatus: 'Completed'
		});
		expect(page).toMatchObject({ pageNumber: 2, pageSize: 25, totalItemCount: 30 });
		expect(page.items.map((track) => [track.id, track.ownerUserId])).toEqual([
			['song-one', userId],
			['foreign', '42']
		]);
	});

	it.each(['page=0', 'genre=Unknown', 'status=Done'])(
		'rejects the invalid music filter %s',
		(search) => {
			expect(() => readUserMusicFilters(new URL(`https://musify.example/music?${search}`))).toThrow(
				expect.objectContaining({ status: 400 })
			);
		}
	);

	it('preserves later-page failures rather than showing a partial catalog', async () => {
		const api = createTypedApiClient({
			baseUrl: 'https://api.example',
			fetch: async (input) => {
				const pageNumber = new URL((input as Request).url).searchParams.get('pageNumber');

				return pageNumber === '1'
					? Response.json({ pageNumber: 1, hasNextPage: true, items: [song] })
					: Response.json({}, { status: 503 });
			}
		});

		await expect(loadCompletedSongs(api, userId)).rejects.toMatchObject({ status: 503 });
	});

	it.each([{ ownerUserId: null }, { audioStatus: 'unknown' }, { duration: -1 }, { tags: [''] }])(
		'rejects invalid song metadata %j',
		async (changes) => {
			const api = createTypedApiClient({
				baseUrl: 'https://api.example',
				fetch: async () =>
					Response.json({ pageNumber: 1, hasNextPage: false, items: [{ ...song, ...changes }] })
			});

			await expect(loadCompletedSongs(api, userId)).rejects.toMatchObject({ status: 502 });
		}
	);

	it('uses the actual creator and only exposes completed owned songs in CreatedSongs', async () => {
		const api = createTypedApiClient({
			baseUrl: 'https://api.example',
			fetch: async (input) => {
				const pathname = new URL((input as Request).url).pathname;

				return Response.json(
					pathname.startsWith('/users/')
						? { id: userId, name: 'Actual creator' }
						: {
								pageNumber: 1,
								hasNextPage: false,
								items: [
									song,
									{ ...song, id: 'queued', audioStatus: 'Pending' },
									{ ...song, id: 'processing', audioStatus: 'Processing' },
									{ ...song, id: 'failed', audioStatus: 'Failed' },
									{ ...song, id: 'foreign', ownerUserId: '42' }
								]
							}
				);
			}
		});

		expect(await loadCreatedSongs(api, userId)).toMatchObject({
			creatorName: 'Actual creator',
			tracks: [{ id: 'song-one' }]
		});
	});

	it('rejects invalid creator IDs before sending API requests', async () => {
		let requests = 0;
		const api = createTypedApiClient({
			baseUrl: 'https://api.example',
			fetch: async () => {
				requests += 1;

				return Response.json({});
			}
		});

		for (const invalidId of ['abc', '0', '-1', '9223372036854775808']) {
			await expect(loadCreatedSongs(api, invalidId)).rejects.toMatchObject({ status: 400 });
		}

		expect(requests).toBe(0);
	});

	it('does not turn an active transcode into a completed or queued state', () => {
		expect(describeProcessingStatus('Pending')).toBe('Queued');
		expect(describeProcessingStatus('Completed')).toBe('Processed');
		expect(describeProcessingStatus('Failed')).toBe('Errors');
		expect(describeProcessingStatus('Processing')).toBe('Processing');
	});
});

describe('Song coauthors', () => {
	it('reads the accepted coauthors of a song list', () => {
		expect(toTrackCoauthors([{ userId: '1', name: 'Alex' }])).toEqual([
			{ userId: '1', name: 'Alex', status: 'Accepted' }
		]);
	});

	it('keeps the status of every coauthor member', () => {
		const member = {
			invitedByUserId: '9',
			invitedAt: '2026-11-25T10:00:00Z',
			acceptedAt: null
		};

		expect(
			toTrackCoauthorMembers({
				items: [
					{ ...member, userId: '1', name: 'Alex', status: 'Accepted' },
					{ ...member, userId: '2', name: 'Nora', status: 'Pending' }
				]
			})
		).toEqual([
			{ userId: '1', name: 'Alex', status: 'Accepted' },
			{ userId: '2', name: 'Nora', status: 'Pending' }
		]);
	});

	it('rejects malformed coauthors instead of hiding them', () => {
		expect(() => toTrackCoauthors([{ userId: '', name: 'Alex' }])).toThrow();
		expect(() =>
			toTrackCoauthorMembers({
				items: [
					{
						userId: '2',
						name: 'Nora',
						status: 'Unknown',
						invitedByUserId: '9',
						invitedAt: '2026-11-25T10:00:00Z',
						acceptedAt: null
					}
				]
			})
		).toThrow();
	});

	it('invites only new users and removes only users taken off the list', () => {
		const original = [
			{ userId: '1', name: 'Alex', status: 'Accepted' as const },
			{ userId: '2', name: 'Nora', status: 'Pending' as const }
		];
		const next = [original[1], { userId: '3', name: 'Liam', status: 'Pending' as const }];

		expect(diffCoauthors(original, next)).toEqual({
			invitedUserIds: ['3'],
			removedUserIds: ['1']
		});
		expect(diffCoauthors(original, original)).toEqual({ invitedUserIds: [], removedUserIds: [] });
	});
});
