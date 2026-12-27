import { describe, expect, it, vi } from 'vitest';

import {
	canAddGenre,
	describeUploadFile,
	parseGenreOptions,
	parseUploadReservation,
	validateUploadMetadata
} from '#lib/data/upload';
import { createTypedApiClient } from '#lib/server/api-client';
import {
	createUploadedTrack,
	readReservationRequest,
	reserveTrackUpload
} from '#lib/server/upload';
import { UploadController } from '#lib/upload/controller.svelte.ts';

const genres = [
	{ genre: 'Indie' as const, incompatibleWith: [] },
	{ genre: 'Ambient' as const, incompatibleWith: ['Rock' as const] },
	{ genre: 'Rock' as const, incompatibleWith: [] }
];
const audio = new File(['audio'], 'Song.wav', { type: 'audio/wav' });
const cover = new File(['picture'], 'Cover.png', { type: 'image/png' });
const reservation = {
	audioIntentId: '11111111-1111-4111-8111-111111111111',
	pictureIntentId: '22222222-2222-4222-8222-222222222222',
	audioContentType: 'audio/wav',
	pictureContentType: 'image/png',
	audioUploadUrl: 'https://storage.example/audio?X-Amz-SignedHeaders=host%3Bif-none-match',
	pictureUploadUrl: 'https://storage.example/picture',
	expiresInSeconds: 120
};

function prepareDrafts(controller: UploadController, files = [audio]) {
	controller.addFiles(files);
	for (const draft of controller.drafts) {
		controller.saveDraft(draft.id, {
			title: draft.title,
			cover,
			tags: ['Indie'],
			isExplicit: false
		});
	}

	return () => controller.drafts;
}

describe('Upload validation and server integration', () => {
	it('rejects unsupported files, inherited extension names, empty files and invalid byte counts', () => {
		expect(describeUploadFile(audio, 'audio')).toMatchObject({
			contentType: 'audio/wav',
			sizeBytes: 5
		});
		for (const file of [
			{ name: 'track.exe', size: 3 },
			{ name: 'track.constructor', size: 3 },
			{ name: 'track.wav', size: 0 },
			{ name: 'track.wav', size: 1.5 }
		]) {
			expect(() => describeUploadFile(file, 'audio')).toThrow();
		}

		expect(() =>
			readReservationRequest({
				audioFileType: 'wav',
				audioContentType: 'text/html',
				expectedAudioSizeBytes: 5,
				pictureFileType: 'png',
				pictureContentType: 'image/png',
				expectedPictureSizeBytes: 7
			})
		).toThrow();
		expect(() =>
			readReservationRequest({
				audioFileType: 'unknown',
				pictureFileType: 'unknown',
				expectedAudioSizeBytes: 5,
				expectedPictureSizeBytes: 7
			})
		).toThrow();
	});

	it('rejects songs over the size limit of the API before anything is uploaded', async () => {
		const maxSizeBytes = 100 * 1024 * 1024;
		const createSong = (sizeBytes: number) => {
			const file = new File(['audio'], 'Long set.wav');
			Object.defineProperty(file, 'size', { value: sizeBytes });

			return file;
		};

		const request = vi.fn<typeof fetch>();
		const controller = new UploadController(request, () => []);

		expect(() => controller.addFiles([audio, createSong(maxSizeBytes + 1)])).toThrow(
			'"Long set.wav" is too large. Each song must not exceed 100 MB.'
		);
		expect(controller.drafts).toHaveLength(0);

		controller.addFiles([createSong(maxSizeBytes)]);
		expect(controller.drafts).toHaveLength(1);
		expect(request).not.toHaveBeenCalled();
	});

	it('validates genres, asymmetric incompatibilities and the backend title limit', () => {
		// The API may add a genre after this build; upload and editing must keep working.
		expect(parseGenreOptions([{ genre: 'Invented', incompatibleWith: [] }])).toHaveLength(1);
		expect(() => parseGenreOptions([{ genre: '', incompatibleWith: [] }])).toThrow();
		expect(() => parseGenreOptions([{ genre: 'Pop' }])).toThrow();
		expect(() => validateUploadMetadata('Song', ['Rock', 'Ambient'], genres)).toThrow();
		expect(() => validateUploadMetadata('Song', [], genres)).toThrow();
		expect(() => validateUploadMetadata('a'.repeat(201), ['Indie'], genres)).toThrow();
		expect(() => validateUploadMetadata('a'.repeat(200), ['Indie'], genres)).not.toThrow();
	});

	it('offers only genres that are not selected and do not conflict in either direction', () => {
		const [indie, ambient, rock] = genres;

		expect(canAddGenre([], indie, genres)).toBe(true);
		expect(canAddGenre(['Indie'], indie, genres)).toBe(false);
		expect(canAddGenre(['Rock'], ambient, genres)).toBe(false);
		expect(canAddGenre(['Ambient'], rock, genres)).toBe(false);
		expect(canAddGenre(['Indie'], rock, genres)).toBe(true);
	});

	it('rejects expired or unsafe upload reservations without exposing a storage proxy', () => {
		expect(() => parseUploadReservation({ ...reservation, expiresInSeconds: 0 })).toThrow();
		expect(() =>
			parseUploadReservation({ ...reservation, audioUploadUrl: 'file:///secret' })
		).toThrow();
		expect(() =>
			parseUploadReservation({
				...reservation,
				audioUploadUrl: 'https://user:password@storage.example/audio'
			})
		).toThrow();
	});

	it('reserves exact file sizes with private credentials and serializes only browser-required fields', async () => {
		let requestBody: unknown;
		const api = createTypedApiClient({
			baseUrl: 'https://api.example',
			accessToken: 'private-token',
			fetch: async (input) => {
				const request = input as Request;
				expect(request.headers.get('authorization')).toBe('Bearer private-token');
				requestBody = await request.json();

				return Response.json({ ...reservation, bucket: 'private-bucket', audioKey: 'private-key' });
			}
		});
		const result = await reserveTrackUpload(api, {
			audioFileType: 'wav',
			audioContentType: 'audio/wav',
			expectedAudioSizeBytes: 5,
			pictureFileType: 'png',
			pictureContentType: 'image/png',
			expectedPictureSizeBytes: 7
		});

		expect(requestBody).toMatchObject({ expectedAudioSizeBytes: 5, expectedPictureSizeBytes: 7 });
		expect(result).toEqual(reservation);
		expect(result).not.toHaveProperty('bucket');
	});

	it('confirms through existing creation only after checking current genre compatibility', async () => {
		const requests: string[] = [];
		const api = createTypedApiClient({
			baseUrl: 'https://api.example',
			fetch: async (input) => {
				const request = input as Request;
				requests.push(new URL(request.url).pathname);
				if (request.method === 'GET') {
					return Response.json(genres);
				}

				expect(await request.json()).toMatchObject({
					title: 'Song',
					tags: ['Indie'],
					isExplicit: true
				});

				return Response.json({
					id: reservation.audioIntentId,
					title: 'Song',
					audioStatus: 'Pending'
				});
			}
		});
		await createUploadedTrack(api, {
			title: ' Song ',
			tags: ['Indie'],
			isExplicit: true,
			audioIntentId: reservation.audioIntentId,
			pictureIntentId: reservation.pictureIntentId
		});
		expect(requests).toEqual(['/genres/available', '/tracks']);
		await expect(
			createUploadedTrack(api, {
				title: 'Song',
				tags: ['Ambient', 'Rock'],
				isExplicit: false,
				audioIntentId: reservation.audioIntentId,
				pictureIntentId: reservation.pictureIntentId
			})
		).rejects.toMatchObject({ status: 400 });
		expect(requests.filter((path) => path === '/tracks')).toHaveLength(1);
	});
});

describe('Upload browser coordination', () => {
	it('orders storage uploads before confirmation, omits credentials, and never uploads a completed draft twice', async () => {
		const requests: { path: string; options?: RequestInit }[] = [];
		const controller = new UploadController(
			async (input, options) => {
				const path = String(input);
				requests.push({ path, options });
				if (path === '/api/uploads/reserve') {
					return Response.json(reservation);
				}

				if (path === '/api/uploads/confirm') {
					return Response.json({ id: reservation.audioIntentId });
				}

				return new Response(null, { status: 200 });
			},
			() => genres
		);
		const drafts = prepareDrafts(controller);
		await controller.uploadAll();
		await controller.uploadAll();

		expect(requests.map((request) => request.path)).toEqual([
			'/api/uploads/reserve',
			reservation.audioUploadUrl,
			reservation.pictureUploadUrl,
			'/api/uploads/confirm'
		]);
		expect(requests[1].options).toMatchObject({
			method: 'PUT',
			credentials: 'omit',
			redirect: 'error',
			headers: { 'Content-Type': 'audio/wav', 'If-None-Match': '*' }
		});
		expect(drafts()[0]).toMatchObject({ stage: 'uploaded', trackId: reservation.audioIntentId });
		controller.dispose();
	});

	it('does not confirm a rejected object and preserves untouched later files', async () => {
		const paths: string[] = [];
		const controller = new UploadController(
			async (input) => {
				paths.push(String(input));

				return input === '/api/uploads/reserve'
					? Response.json(reservation)
					: new Response(null, { status: 403 });
			},
			() => genres
		);
		const drafts = prepareDrafts(controller, [audio, new File(['second'], 'Second.wav')]);
		await controller.uploadAll();
		await controller.uploadAll();

		expect(paths).toEqual(['/api/uploads/reserve', reservation.audioUploadUrl]);
		expect(drafts().map((draft) => draft.stage)).toEqual(['failed', 'draft']);
		controller.dispose();
	});

	it('preserves spaces while editing a title and trims only the submitted metadata', async () => {
		let submittedTitle = '';
		const controller = new UploadController(
			async (input, options) => {
				if (input === '/api/uploads/reserve') {
					return Response.json(reservation);
				}

				if (input === '/api/uploads/confirm') {
					submittedTitle = JSON.parse(String(options?.body)).title;

					return Response.json({ id: reservation.audioIntentId });
				}

				return new Response();
			},
			() => genres
		);
		const drafts = prepareDrafts(controller);
		controller.saveDraft(drafts()[0].id, {
			title: 'New song ',
			cover,
			tags: ['Indie'],
			isExplicit: false
		});

		expect(drafts()[0].title).toBe('New song ');
		await controller.uploadAll();
		expect(submittedTitle).toBe('New song');
		expect(drafts()[0]).toMatchObject({ stage: 'uploaded', isCreationUncertain: false });
		controller.dispose();
	});

	it('does not repeat an ambiguous creation or allow uploaded-track editing', async () => {
		let confirmations = 0;
		const controller = new UploadController(
			async (input) => {
				if (input === '/api/uploads/reserve') {
					return Response.json(reservation);
				}

				if (input === '/api/uploads/confirm') {
					confirmations += 1;
					throw new Error('Response lost after commit.');
				}

				return new Response();
			},
			() => genres
		);
		const drafts = prepareDrafts(controller);
		await controller.uploadAll();
		await controller.uploadAll();
		controller.saveDraft(drafts()[0].id, {
			title: 'Changed',
			cover,
			tags: ['Indie'],
			isExplicit: true
		});

		expect(confirmations).toBe(1);
		expect(drafts()[0]).toMatchObject({
			stage: 'failed',
			title: 'Song',
			isCreationUncertain: true
		});
		await controller.uploadAll();
		expect(confirmations).toBe(1);
		controller.dispose();
	});

	it('lets a draft be corrected after the server rejects its creation', async () => {
		let confirmations = 0;
		const controller = new UploadController(
			async (input) => {
				if (input === '/api/uploads/reserve') {
					return Response.json(reservation);
				}

				if (input === '/api/uploads/confirm') {
					confirmations += 1;

					return confirmations === 1
						? new Response(null, { status: 400 })
						: Response.json({ id: reservation.audioIntentId });
				}

				return new Response();
			},
			() => genres
		);
		const drafts = prepareDrafts(controller);
		await controller.uploadAll();
		expect(drafts()[0]).toMatchObject({ stage: 'failed', isCreationUncertain: false });

		controller.saveDraft(drafts()[0].id, {
			title: 'Corrected',
			cover,
			tags: ['Indie'],
			isExplicit: false
		});
		await controller.uploadAll();
		expect(drafts()[0]).toMatchObject({ stage: 'uploaded', title: 'Corrected' });
		controller.dispose();
	});

	it('keeps a draft locked when a gateway error hides the creation result', async () => {
		const controller = new UploadController(
			async (input) => {
				if (input === '/api/uploads/reserve') {
					return Response.json(reservation);
				}

				return new Response(null, { status: input === '/api/uploads/confirm' ? 502 : 200 });
			},
			() => genres
		);
		const drafts = prepareDrafts(controller);
		await controller.uploadAll();
		expect(drafts()[0]).toMatchObject({ stage: 'failed', isCreationUncertain: true });
		controller.dispose();
	});

	it('leaves incomplete drafts alone and aborts pending uploads on disposal', async () => {
		const incomplete = new UploadController(
			async () => {
				throw new Error('An incomplete draft must not be sent.');
			},
			() => genres
		);
		incomplete.addFiles([audio]);
		await incomplete.uploadAll();
		expect(incomplete.drafts[0]?.stage).toBe('draft');
		incomplete.dispose();

		let signal: AbortSignal | null = null;
		const controller = new UploadController(
			async (_input, options) => {
				signal = options?.signal ?? null;

				return new Promise<Response>((_resolve, reject) => {
					options?.signal?.addEventListener('abort', () => reject(new Error('Cancelled.')));
				});
			},
			() => genres
		);
		prepareDrafts(controller);
		const pending = controller.uploadAll();
		controller.dispose();
		await pending;
		expect(signal).toMatchObject({ aborted: true });
	});
});
