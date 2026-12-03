import { describe, expect, it } from 'vitest';

import { toCatalogTrack } from '#lib/data/tracks';

const track = { id: 'track-1', title: 'Song', artist: 'Artist', duration: 120 };

describe('song albums', () => {
	it('keeps every album that contains the song', () => {
		const albums = [
			{ id: 'album-1', title: 'First' },
			{ id: 'album-2', title: 'Second' }
		];

		expect(toCatalogTrack({ ...track, albums }).albums).toEqual(albums);
	});

	it('leaves albums absent when the source does not report them', () => {
		expect(toCatalogTrack(track)).not.toHaveProperty('albums');
	});

	it('rejects an album without a title', () => {
		expect(() => toCatalogTrack({ ...track, albums: [{ id: 'album-1', title: ' ' }] })).toThrow(
			'album title'
		);
	});
});
