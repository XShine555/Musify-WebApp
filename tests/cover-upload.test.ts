import { describe, expect, it } from 'vitest';

import { describeCollectionCover } from '#lib/data/playlists';
import { describeUploadFile } from '#lib/data/upload';
import { parseCoverReservation, readCoverReservationRequest } from '#lib/server/cover-upload';

const COLLECTION_RULES = { describeCover: describeCollectionCover };
const TRACK_RULES = {
	describeCover: (file: { name: string; size: number }) => describeUploadFile(file, 'picture')
};
const INTENT_ID = '0b9f5e1c-6a4d-4c1e-9f0a-3d2b7c8e9a10';
const reservation = {
	intentId: INTENT_ID,
	contentType: 'image/png',
	expiresInSeconds: 300,
	uploadUrl: 'https://storage.example/upload?signature=abc'
};

describe('cover reservation requests', () => {
	it('accepts a matching extension, content type and size', () => {
		const request = { fileType: 'png', contentType: 'image/png', expectedSizeBytes: 1024 };

		expect(readCoverReservationRequest(request, COLLECTION_RULES)).toEqual(request);
	});

	it.each([
		['a missing body', null],
		[
			'a content type that does not match the extension',
			{ fileType: 'png', contentType: 'image/jpeg', expectedSizeBytes: 5 }
		],
		[
			'an unsupported extension',
			{ fileType: 'gif', contentType: 'image/gif', expectedSizeBytes: 5 }
		],
		['an empty file', { fileType: 'png', contentType: 'image/png', expectedSizeBytes: 0 }],
		['a fractional size', { fileType: 'png', contentType: 'image/png', expectedSizeBytes: 1.5 }],
		['a size sent as text', { fileType: 'png', contentType: 'image/png', expectedSizeBytes: '5' }],
		[
			'a file over 10 MB',
			{ fileType: 'png', contentType: 'image/png', expectedSizeBytes: 10 * 1024 * 1024 + 1 }
		]
	])('rejects %s for albums and playlists', (_name, body) => {
		expect(() => readCoverReservationRequest(body, COLLECTION_RULES)).toThrow(
			expect.objectContaining({ status: 400 })
		);
	});

	it('keeps WebP for song covers but not for albums and playlists', () => {
		const request = { fileType: 'webp', contentType: 'image/webp', expectedSizeBytes: 2048 };

		expect(readCoverReservationRequest(request, TRACK_RULES)).toEqual(request);
		expect(() => readCoverReservationRequest(request, COLLECTION_RULES)).toThrow(
			expect.objectContaining({ status: 400 })
		);
	});
});

describe('cover reservations from the API', () => {
	it('returns the checked reservation', () => {
		expect(parseCoverReservation({ ...reservation, bucket: 'private' }, 'image/png')).toEqual(
			reservation
		);
	});

	it.each([
		['a missing body', null],
		['an id that is not a UUID', { ...reservation, intentId: 'abc' }],
		['another content type', { ...reservation, contentType: 'image/jpeg' }],
		['a zero expiration', { ...reservation, expiresInSeconds: 0 }],
		['a non-numeric expiration', { ...reservation, expiresInSeconds: 'soon' }],
		[
			'an upload URL with credentials',
			{ ...reservation, uploadUrl: 'https://user:pass@storage.example/x' }
		],
		[
			'an upload URL with a fragment',
			{ ...reservation, uploadUrl: 'https://storage.example/x#frag' }
		],
		['an upload URL that is not http(s)', { ...reservation, uploadUrl: 'ftp://storage.example/x' }],
		['an upload URL that is not a URL', { ...reservation, uploadUrl: 'storage' }],
		['a missing upload URL', { ...reservation, uploadUrl: undefined }]
	])('rejects %s with 502', (_name, value) => {
		expect(() => parseCoverReservation(value, 'image/png')).toThrow(
			expect.objectContaining({ status: 502 })
		);
	});
});
