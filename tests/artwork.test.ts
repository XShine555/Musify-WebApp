import { describe, expect, it } from 'vitest';

import { proxyArtwork } from '#lib/server/artwork';
import { toMixCollection, toMixTracks, toPlaylistCollection } from '#lib/data/home';

describe('Artwork delivery', () => {
	it('keeps user credentials server-side, validates size, and streams private image bytes', async () => {
		let requestedUrl = '';
		let requestOptions: RequestInit | undefined;
		const result = await proxyArtwork({
			baseUrl: 'https://api.example/prefix',
			accessToken: 'private-token',
			kind: 'tracks',
			id: 'track-one',
			request: new Request('https://app.example/api/tracks/track-one/cover?size=invalid'),
			fetch: async (input, options) => {
				requestedUrl = String(input);
				requestOptions = options;

				return new Response(new Uint8Array([1, 2, 3]), {
					headers: { 'Content-Type': 'image/webp' }
				});
			}
		});

		expect(requestedUrl).toBe('https://api.example/prefix/tracks/track-one/cover?size=medium');
		expect(new Headers(requestOptions?.headers).get('authorization')).toBe('Bearer private-token');
		expect(requestOptions?.redirect).toBe('error');
		expect(result.headers.get('cache-control')).toBe(
			'private, max-age=300, stale-while-revalidate=86400'
		);
		expect(result.headers.get('authorization')).toBeNull();
		expect([...new Uint8Array(await result.arrayBuffer())]).toEqual([1, 2, 3]);
	});

	it('identifies an image by its content, so an unchanged cover is not sent again', async () => {
		const readTag = async (bytes: number[]) => {
			const cover = await proxyArtwork({
				baseUrl: 'https://api.example',
				accessToken: null,
				kind: 'albums',
				id: 'album-one',
				request: new Request('https://app.example/api/albums/album-one/cover'),
				fetch: async () =>
					new Response(new Uint8Array(bytes), { headers: { 'Content-Type': 'image/webp' } })
			});

			return cover.headers.get('etag');
		};

		expect(await readTag([1, 2])).toMatch(/^"[\w-]+"$/);
		expect(await readTag([1, 2])).toBe(await readTag([1, 2]));
		expect(await readTag([1, 3])).not.toBe(await readTag([1, 2]));
	});

	it('preserves missing-artwork responses and rejects active document content', async () => {
		const options = {
			baseUrl: 'https://api.example',
			accessToken: null,
			kind: 'playlists' as const,
			id: 'playlist-one',
			request: new Request('https://app.example/api/playlists/playlist-one/cover?size=small')
		};
		const missing = await proxyArtwork({
			...options,
			fetch: async () => new Response(null, { status: 404 })
		});
		expect(missing.status).toBe(404);
		expect(missing.headers.get('cache-control')).toBe('private, no-store');
		await expect(
			proxyArtwork({
				...options,
				fetch: async () =>
					new Response('<html>', {
						headers: { 'Content-Type': 'text/html' }
					})
			})
		).rejects.toMatchObject({ status: 502 });
	});
});

describe('Home artwork and mix adapters', () => {
	it('uses the real first mix track for artwork and queue data without inventing a mix-cover API', () => {
		const mix = {
			id: 'mix-one',
			title: 'Tu mezcla diaria',
			subtitle: null,
			kind: 'Daily' as const,
			itemCount: 1,
			items: [
				{
					trackId: 'track-one',
					title: 'Track',
					artist: null,
					durationSeconds: '120',
					listensCount: 2
				}
			]
		};
		expect(toMixCollection(mix).coverSrc).toBe('/api/tracks/track-one/cover?size=medium');
		expect(toMixTracks(mix)[0]).toMatchObject({
			id: 'track-one',
			artist: '',
			durationSeconds: 120
		});
		expect(toMixCollection({ ...mix, items: [] }).coverSrc).toBeUndefined();
	});

	it('names a mix by its kind, and keeps the texts of an older API that sends none', () => {
		const olderMix = {
			id: 'mix-one',
			title: 'Descubrimiento',
			subtitle: 'Canciones por escuchar.',
			itemCount: 0,
			items: []
		};

		expect(toMixCollection({ ...olderMix, kind: 'Discovery' })).toMatchObject({
			title: 'Discovery',
			subtitle: 'Songs from your library you have not played yet.'
		});

		expect(toMixCollection(olderMix as Parameters<typeof toMixCollection>[0])).toMatchObject({
			title: 'Descubrimiento',
			subtitle: 'Canciones por escuchar.'
		});
	});

	it('routes playlist images through the independent BFF, without storage keys or tokens', () => {
		const playlist = {
			id: 'playlist-one',
			name: 'Real playlist',
			description: null,
			smallImageKeyName: 'private-storage-key',
			mediumImageKeyName: null,
			largeImageKeyName: null,
			visibility: 'Private' as const,
			createdAt: '',
			updatedAt: '',
			coverTrackIds: []
		};
		expect(toPlaylistCollection(playlist).coverSrc).toBe(
			'/api/playlists/playlist-one/cover?size=medium'
		);
	});
});
