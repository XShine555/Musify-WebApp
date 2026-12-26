import { describe, expect, it } from 'vitest';

import { createTypedApiClient } from '#lib/server/api-client';
import { loadHomeData } from '#lib/server/home';
import { formatWeeklyListeningStats, toFeaturedPlaylist } from '#lib/data/home';

describe('Home API coordination', () => {
	it('keeps user IDs precise, forwards each session token, and avoids shared caching', async () => {
		const requests: Request[] = [];
		const fetcher: typeof fetch = async (input) => {
			const request = input as Request;
			requests.push(request);
			const pathname = new URL(request.url).pathname;

			if (pathname.endsWith('/listening-stats')) {
				return Response.json({ tracksThisWeek: '24', secondsThisWeek: '30900', streakDays: '7' });
			}

			if (pathname.startsWith('/playlists/users/')) {
				return Response.json({ items: [], totalItemCount: 0 });
			}

			if (pathname === '/playlists/featured') {
				return Response.json({ title: 'Not found' }, { status: 404 });
			}

			return Response.json([]);
		};

		const firstApi = createTypedApiClient({
			baseUrl: 'https://api.example',
			fetch: fetcher,
			accessToken: 'first-user'
		});
		const secondApi = createTypedApiClient({
			baseUrl: 'https://api.example',
			fetch: fetcher,
			accessToken: 'second-user'
		});

		const results = await Promise.all([
			loadHomeData({ api: firstApi, userId: '9007199254740993' }),
			loadHomeData({ api: secondApi, userId: '9007199254740995' })
		]);

		expect(requests).toHaveLength(10);
		expect(requests.every((request) => request.cache === 'no-store')).toBe(true);

		for (const { token, userId } of [
			{ token: 'first-user', userId: '9007199254740993' },
			{ token: 'second-user', userId: '9007199254740995' }
		]) {
			const sent = requests
				.filter((request) => request.headers.get('authorization') === `Bearer ${token}`)
				.map((request) => new URL(request.url));

			expect(sent.map((url) => url.pathname).sort()).toEqual([
				'/mixes',
				'/playlists/featured',
				`/playlists/users/${userId}`,
				`/users/${userId}/listening-history`,
				`/users/${userId}/listening-stats`
			]);
			expect(
				sent
					.find((url) => url.pathname.startsWith('/playlists/users/'))
					?.searchParams.get('pageSize')
			).toBe('3');
		}

		expect(results[0].recentTracks).toEqual([]);
		// Nothing is featured until an administrator chooses it, which is not a failure.
		expect(results[0].featured).toBeNull();
		expect(formatWeeklyListeningStats(results[0].listeningStats)).toEqual({
			newSongs: '24',
			listeningTime: '8h 35m',
			streak: '7 days'
		});
	});

	it.each([401, 403, 503])(
		'preserves a %i instead of turning failed statistics into zeros',
		async (status) => {
			const api = createTypedApiClient({
				baseUrl: 'https://api.example',
				fetch: async (input) => {
					const pathname = new URL((input as Request).url).pathname;

					if (pathname.endsWith('/listening-stats')) {
						return Response.json({ message: 'Unavailable' }, { status });
					}

					return Response.json(pathname.startsWith('/playlists/') ? { items: [] } : []);
				},
				accessToken: 'session-token'
			});

			await expect(loadHomeData({ api, userId: '123' })).rejects.toMatchObject({ status });
		}
	);

	it('rejects malformed successful playlist responses as upstream failures', async () => {
		const api = createTypedApiClient({
			baseUrl: 'https://api.example',
			fetch: async (input) => {
				const pathname = new URL((input as Request).url).pathname;

				if (pathname.startsWith('/playlists/')) {
					return Response.json(null);
				}

				if (pathname.endsWith('/listening-stats')) {
					return Response.json({ tracksThisWeek: 0, secondsThisWeek: 0, streakDays: 0 });
				}

				return Response.json([]);
			},
			accessToken: 'session-token'
		});

		await expect(loadHomeData({ api, userId: '123' })).rejects.toMatchObject({ status: 502 });
	});

	it('rejects missing identity before making API requests', async () => {
		let requestCount = 0;
		const api = createTypedApiClient({
			baseUrl: 'https://api.example',
			fetch: async () => {
				requestCount++;

				return Response.json([]);
			}
		});

		await expect(loadHomeData({ api, userId: ' ' })).rejects.toMatchObject({ status: 401 });
		expect(requestCount).toBe(0);
	});
});

describe('weekly listening statistics', () => {
	it('formats real zero counts and singular streaks', () => {
		expect(
			formatWeeklyListeningStats({ tracksThisWeek: 0, secondsThisWeek: 0, streakDays: 0 })
		).toEqual({ newSongs: '0', listeningTime: '0h 0m', streak: '0 days' });
		expect(
			formatWeeklyListeningStats({ tracksThisWeek: 1, secondsThisWeek: 3599, streakDays: 1 }).streak
		).toBe('1 day');
	});

	it.each(['', 'NaN', '-1', 'Infinity', '1.5'])('rejects invalid counts: %s', (tracksThisWeek) => {
		expect(() =>
			formatWeeklyListeningStats({ tracksThisWeek, secondsThisWeek: 0, streakDays: 0 })
		).toThrow();
	});

	it('converts the featured playlist with its owner, length and most played songs', () => {
		const track = { id: 'track-1', title: 'Song', artist: 'Ana', duration: '120', albums: [] };
		const featured = toFeaturedPlaylist({
			playList: {
				id: '11111111-1111-4111-8111-111111111111',
				name: 'Night drive',
				description: null,
				ownerName: 'Ana',
				visibility: 'Public',
				updatedAt: '2026-10-09T00:00:00Z',
				trackCount: '1',
				coverTrackIds: [],
				role: 'None'
			},
			durationSeconds: '120',
			mostPlayedTracks: [track]
		} as unknown as Parameters<typeof toFeaturedPlaylist>[0]);

		expect(featured).toMatchObject({ ownerName: 'Ana', trackCount: 1, durationSeconds: 120 });
		expect(featured.mostPlayedTracks.map(({ title }) => title)).toEqual(['Song']);
	});
});
