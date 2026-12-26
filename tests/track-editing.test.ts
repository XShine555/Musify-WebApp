import { describe, expect, it, vi } from 'vitest';

import type { ManagedTrack } from '#lib/types/music';
import { saveTrackDraft } from '#lib/tracks/save';
import { syncTrackCoauthors } from '#lib/tracks/coauthors';

const trackId = '11111111-1111-4111-8111-111111111111';
const pictureIntentId = '22222222-2222-4222-8222-222222222222';
const track: ManagedTrack = {
	id: trackId,
	title: 'Original title',
	artist: 'Artist',
	durationSeconds: 180,
	audioStatus: 'Completed',
	genres: ['Rock'],
	isExplicit: false,
	coauthors: [],
	createdAt: '2026-10-01T10:00:00Z'
};
const availableGenres = [{ genre: 'Rock' as const, incompatibleWith: [] }];

describe('saveTrackDraft', () => {
	it('refuses a cover over 10 MB before it sends anything', async () => {
		const request = vi.fn<typeof fetch>();
		const cover = new File([new Uint8Array(10 * 1024 * 1024 + 1)], 'cover.webp');

		await expect(
			saveTrackDraft({
				request,
				track,
				title: 'New title',
				genres: ['Rock'],
				availableGenres,
				cover,
				signal: new AbortController().signal
			})
		).rejects.toThrow('The cover must not exceed 10 MB.');
		expect(request).not.toHaveBeenCalled();
	});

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
			signal: new AbortController().signal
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
			signal: new AbortController().signal
		});

		expect(requests.map((item) => item.method)).toEqual([
			'POST',
			'PUT',
			'PUT',
			'PATCH',
			'GET',
			'GET',
			'GET'
		]);
		expect(requests[0].url).toBe('http://localhost/api/tracks/upload-picture');
		expect(requests[1].url).toContain('storage.example');
		expect(requests[1].credentials).toBe('omit');
		expect(requests[2].url).toBe(`http://localhost/api/tracks/${trackId}`);
		expect(await requests[2].json()).toEqual({ title: 'Updated title', tags: ['Rock'] });
		expect(requests[3].url).toBe(`http://localhost/api/tracks/${trackId}`);
		expect(await requests[3].json()).toEqual({ imageIntentId: pictureIntentId });
		// The cover keeps its URL, so every cached size is replaced with the new picture.
		expect(requests.slice(4).map((item) => `${item.cache} ${item.url}`)).toEqual(
			['small', 'medium', 'large'].map(
				(size) => `reload http://localhost/api/tracks/${trackId}/cover?size=${size}`
			)
		);
	});
});

describe('syncTrackCoauthors', () => {
	it('removes coauthors one by one and invites the new ones in a single request', async () => {
		const requests: Request[] = [];
		const request: typeof fetch = async (input, init) => {
			const httpRequest = new Request(new URL(String(input), 'http://localhost'), init);
			requests.push(httpRequest);

			return httpRequest.method === 'DELETE'
				? new Response(null, { status: 204 })
				: Response.json([]);
		};

		await syncTrackCoauthors({
			request,
			trackId,
			changes: { invitedUserIds: ['3', '4'], removedUserIds: ['1'] },
			signal: new AbortController().signal
		});

		expect(requests.map((item) => `${item.method} ${new URL(item.url).pathname}`)).toEqual([
			`DELETE /api/tracks/${trackId}/coauthors/1`,
			`POST /api/tracks/${trackId}/coauthors`
		]);
		expect(await requests[1].json()).toEqual({ userIds: ['3', '4'] });
	});

	it('continues with the rest when an earlier attempt already removed a coauthor', async () => {
		const removedPaths: string[] = [];
		const request: typeof fetch = async (input) => {
			removedPaths.push(String(input));

			return new Response(null, { status: removedPaths.length === 1 ? 404 : 204 });
		};

		await syncTrackCoauthors({
			request,
			trackId,
			changes: { invitedUserIds: [], removedUserIds: ['1', '2'] },
			signal: new AbortController().signal
		});

		expect(removedPaths).toEqual([
			`/api/tracks/${trackId}/coauthors/1`,
			`/api/tracks/${trackId}/coauthors/2`
		]);
	});

	it('sends nothing when the coauthors did not change and reports a failed removal', async () => {
		const request = vi.fn<typeof fetch>(async () => new Response(null, { status: 403 }));
		const signal = new AbortController().signal;

		await syncTrackCoauthors({
			request,
			trackId,
			changes: { invitedUserIds: [], removedUserIds: [] },
			signal
		});
		expect(request).not.toHaveBeenCalled();

		await expect(
			syncTrackCoauthors({
				request,
				trackId,
				changes: { invitedUserIds: [], removedUserIds: ['1'] },
				signal
			})
		).rejects.toThrow('A coauthor could not be removed (403).');
	});
});
