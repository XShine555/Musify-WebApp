import { describe, expect, it } from 'vitest';

import { isAlbumSummary } from '#lib/data/albums';
import { loadAlbumSearchPage } from '#lib/server/album-search';
import { createTypedApiClient } from '#lib/server/api-client';
import { loadSearchPage, readSearchParameters } from '#lib/server/search';
import { parseSearchPage } from '#lib/data/search';
import { isCatalogTrack } from '#lib/data/tracks';

const TRACK_PAGE_OPTIONS = { itemsKey: 'tracks', isItem: isCatalogTrack };

describe('Catalog search', () => {
	it('adapts wrapped tracks and sends the exact query and page with private credentials', async () => {
		let request: Request | undefined;
		const api = createTypedApiClient({
			baseUrl: 'https://api.example',
			accessToken: 'user-token',
			fetch: async (input) => {
				request = input as Request;

				return Response.json({
					pageNumber: '2',
					totalItemCount: '25',
					hasNextPage: false,
					hasPreviousPage: true,
					items: [
						{ track: { id: 'track-one', title: 'Indie & soul', artist: null, duration: '123' } }
					]
				});
			}
		});
		const result = await loadSearchPage({ api, query: 'indie & soul', pageNumber: 2 });

		expect(result).toMatchObject({
			pageNumber: 2,
			totalItemCount: 25,
			tracks: [{ id: 'track-one', artist: '', durationSeconds: 123 }]
		});
		expect(request?.headers.get('authorization')).toBe('Bearer user-token');
		expect(request?.cache).toBe('no-store');
		expect(new URL(request?.url ?? '').searchParams.get('name')).toBe('indie & soul');
		expect(new URL(request?.url ?? '').searchParams.get('pageSize')).toBe('24');
		expect(parseSearchPage(result, TRACK_PAGE_OPTIONS)).toEqual({
			query: result.query,
			pageNumber: result.pageNumber,
			totalItemCount: result.totalItemCount,
			hasNextPage: result.hasNextPage,
			items: result.tracks
		});
	});

	it.each(['0', '-1', '1.5', 'Infinity', '2147483648', ''])('rejects invalid page %s', (page) => {
		expect(() =>
			readSearchParameters(new URL(`https://app.example/search?page=${page}`))
		).toThrow();
	});

	it('loads later album pages and reports whether more follow', async () => {
		let requested = new URLSearchParams();
		const id = '11111111-1111-4111-8111-111111111111';
		const api = createTypedApiClient({
			baseUrl: 'https://api.example',
			fetch: async (input) => {
				requested = new URL((input as Request).url).searchParams;

				return Response.json({
					items: [
						{ album: { id, title: 'Album', ownerUserId: '42', ownerName: 'Ana', trackCount: '3' } }
					],
					pageNumber: 2,
					totalItemCount: 60,
					hasPreviousPage: true,
					hasNextPage: true
				});
			}
		});

		const page = await loadAlbumSearchPage({ api, query: 'night', pageNumber: 2 });

		expect(Object.fromEntries(requested)).toEqual({
			title: 'night',
			pageNumber: '2',
			pageSize: '24'
		});
		expect(page).toMatchObject({ pageNumber: 2, totalItemCount: 60, hasNextPage: true });
		expect(
			parseSearchPage(page, { itemsKey: 'albums', isItem: isAlbumSummary }).items
		).toMatchObject([{ id, title: 'Album', trackCount: 3 }]);
		await expect(loadAlbumSearchPage({ api, query: 'night', pageNumber: 1 })).rejects.toMatchObject(
			{ status: 502 }
		);
	});

	it('trims input without losing special characters', () => {
		expect(
			readSearchParameters(new URL('https://app.example/search?query=%20indie%20%26%20soul%20'))
		).toEqual({ query: 'indie & soul', pageNumber: 1 });
	});

	it('preserves failures and rejects malformed metadata and unwrapped tracks', async () => {
		const apiFor = (body: unknown, status = 200) =>
			createTypedApiClient({
				baseUrl: 'https://api.example',
				fetch: async () => Response.json(body, { status })
			});
		await expect(
			loadSearchPage({ api: apiFor({}, 503), query: '', pageNumber: 1 })
		).rejects.toMatchObject({ status: 503 });
		for (const body of [
			{
				pageNumber: 1,
				totalItemCount: null,
				items: [],
				hasNextPage: false,
				hasPreviousPage: false
			},
			{
				pageNumber: 1,
				totalItemCount: 1,
				items: [{ id: 'unwrapped' }],
				hasNextPage: false,
				hasPreviousPage: false
			},
			{ pageNumber: 1, totalItemCount: 1, items: [], hasNextPage: true, hasPreviousPage: false }
		]) {
			await expect(
				loadSearchPage({ api: apiFor(body), query: '', pageNumber: 1 })
			).rejects.toMatchObject({ status: 502 });
		}
	});

	it('rejects unsafe durations in browser responses', () => {
		expect(() =>
			parseSearchPage(
				{
					query: 'song',
					pageNumber: 1,
					totalItemCount: 1,
					hasNextPage: false,
					tracks: [{ id: 'one', title: 'Song', artist: 'Artist', durationSeconds: -1 }]
				},
				TRACK_PAGE_OPTIONS
			)
		).toThrow();
	});
});
