import { afterEach, describe, expect, it, vi } from 'vitest';

import { toNotification } from '#lib/data/notifications';
import { toCatalogTrack } from '#lib/data/tracks';
import { convertItems } from '#lib/server/pagination';

const song = { id: 'one', title: 'Song', artist: null, duration: '120' };

describe('Items of an API list', () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it('shows the valid songs and logs the broken field of the one left out', () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		const songs = convertItems([song, { ...song, id: 'two', duration: 'long' }], toCatalogTrack);

		expect(songs.map(({ id }) => id)).toEqual(['one']);
		expect(warn).toHaveBeenCalledOnce();
		expect(String(warn.mock.calls[0]?.[1])).toContain('durationSeconds');
	});

	it('fails when nothing in the list is valid instead of showing it empty', () => {
		expect(() => convertItems([{ ...song, title: '' }], toCatalogTrack)).toThrow('title');
		expect(convertItems([], toCatalogTrack)).toEqual([]);
	});

	it('keeps a notification of a type this build does not know', () => {
		const notification = {
			id: 'notice',
			type: 'AlbumReleased' as 'Unknown',
			actorUserId: '7',
			actorName: 'Nora',
			resourceKind: 'Album' as 'Unknown',
			resourceId: 'album',
			resourceName: 'New album',
			createdAt: '2026-12-01T10:00:00Z',
			readAt: null
		};

		expect(toNotification(notification)).toMatchObject({
			type: 'Unknown',
			resourceKind: 'Unknown',
			resourceName: 'New album'
		});
	});
});
