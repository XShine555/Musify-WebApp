import { describe, expect, it } from 'vitest';

import { createTypedApiClient } from '#lib/server/api-client';
import { loadCreatedSongs, loadUserMusic } from '#lib/server/music';
import { describeProcessingStatus } from '#lib/data/music';

const userId = '9007199254740993';
const song = {
	id: 'song-one',
	title: 'Tide',
	artist: 'Creator',
	ownerUserId: userId,
	duration: '120',
	tags: ['Indie'],
	audioStatus: 'Completed'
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

			const [track] = await loadUserMusic(api, userId);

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
						{
							...song,
							id: `owned-${pageNumber}`,
							audioStatus: pageNumber === 1 ? 'Pending' : 'Completed'
						},
						{ ...song, id: `foreign-${pageNumber}`, ownerUserId: '42' }
					]
				});
			}
		});
		const tracks = await loadUserMusic(api, userId);

		expect(tracks.map((track) => track.id)).toEqual(['owned-1', 'owned-2']);
		expect(tracks[0]).toMatchObject({
			audioStatus: 'Pending',
			genres: ['Indie'],
			durationSeconds: 120
		});
		expect('album' in tracks[0]).toBe(false);
		expect(
			requests.every(
				(request) =>
					request.cache === 'no-store' &&
					request.headers.get('authorization') === 'Bearer private-token' &&
					new URL(request.url).pathname === `/tracks/users/${userId}`
			)
		).toBe(true);
	});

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

		await expect(loadUserMusic(api, userId)).rejects.toMatchObject({ status: 503 });
	});

	it.each([{ ownerUserId: null }, { audioStatus: 'unknown' }, { duration: -1 }, { tags: [''] }])(
		'rejects invalid song metadata %j',
		async (changes) => {
			const api = createTypedApiClient({
				baseUrl: 'https://api.example',
				fetch: async () =>
					Response.json({ pageNumber: 1, hasNextPage: false, items: [{ ...song, ...changes }] })
			});

			await expect(loadUserMusic(api, userId)).rejects.toMatchObject({ status: 502 });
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
