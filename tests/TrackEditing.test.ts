import { describe, expect, it, vi } from 'vitest';

import type { ManagedTrack } from '#lib/types/music';
import { saveTrackDraft } from '#lib/tracks/save';

const trackId = '11111111-1111-4111-8111-111111111111';
const pictureIntentId = '22222222-2222-4222-8222-222222222222';
const track: ManagedTrack = {
	id: trackId,
	title: 'Original title',
	artist: 'Artist',
	durationSeconds: 180,
	audioStatus: 'Completed',
	genres: ['Rock'],
	createdAt: '2026-10-01T10:00:00Z'
};
const availableGenres = [{ genre: 'Rock' as const, incompatibleWith: [] }];

describe('saveTrackDraft', () => {
	it('sends the full metadata without a picture change when no new cover is selected', async () => {
		const requests: Request[] = [];
		const request: typeof fetch = async (input, init) => {
			const httpRequest = new Request(new URL(String(input), 'http://localhost'), init);
			requests.push(httpRequest);

			return Response.json({ id: trackId });
		};

		await saveTrackDraft({
			request,
			track,
			title: '  Updated title  ',
			genres: ['Rock'],
			availableGenres,
			cover: null,
			signal: new AbortController().signal,
			isIllustrative: false
		});

		expect(requests).toHaveLength(1);
		expect(requests[0].method).toBe('PUT');
		expect(requests[0].url).toBe(`http://localhost/api/tracks/${trackId}`);
		expect(await requests[0].json()).toEqual({
			title: 'Updated title',
			tags: ['Rock']
		});
	});

	it('reserves and uploads a cover before changing it after the metadata update', async () => {
		const requests: Request[] = [];
		const request: typeof fetch = async (input, init) => {
			const httpRequest = new Request(new URL(String(input), 'http://localhost'), init);
			requests.push(httpRequest);
			if (httpRequest.url === 'http://localhost/api/tracks/upload-picture') {
				return Response.json({
					intentId: pictureIntentId,
					contentType: 'image/png',
					expiresInSeconds: 300,
					uploadUrl: 'https://storage.example/upload?X-Amz-SignedHeaders=content-type'
				});
			}

			if (httpRequest.url.startsWith('https://storage.example/')) {
				return new Response(null, { status: 200 });
			}

			return Response.json({ id: trackId });
		};

		const cover = new File(['cover'], 'cover.png', { type: 'image/png' });

		await saveTrackDraft({
			request,
			track,
			title: 'Updated title',
			genres: ['Rock'],
			availableGenres,
			cover,
			signal: new AbortController().signal,
			isIllustrative: false
		});

		expect(requests.map((item) => item.method)).toEqual(['POST', 'PUT', 'PUT', 'PATCH']);
		expect(requests[0].url).toBe('http://localhost/api/tracks/upload-picture');
		expect(requests[1].url).toContain('storage.example');
		expect(requests[1].credentials).toBe('omit');
		expect(requests[2].url).toBe(`http://localhost/api/tracks/${trackId}`);
		expect(await requests[2].json()).toEqual({ title: 'Updated title', tags: ['Rock'] });
		expect(requests[3].url).toBe(`http://localhost/api/tracks/${trackId}`);
		expect(await requests[3].json()).toEqual({ imageIntentId: pictureIntentId });
	});

	it('does not send illustrative songs to the API', async () => {
		const request = vi.fn<typeof fetch>();

		await expect(
			saveTrackDraft({
				request,
				track,
				title: 'Updated title',
				genres: ['Rock'],
				availableGenres,
				cover: null,
				signal: new AbortController().signal,
				isIllustrative: true
			})
		).rejects.toThrow('Illustrative songs cannot be saved.');
		expect(request).not.toHaveBeenCalled();
	});
});
