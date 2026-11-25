import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
	filterAdminActivity,
	filterAdminAlbums,
	filterAdminPlaylists,
	filterAdminSongs,
	filterAdminUsers,
	formatActivityDate,
	formatStorageSize,
	listAddableCollectionSongs,
	listSongOwners,
	summarizeStorage
} from '#lib/data/admin';
import { createAdminLayoutFixture } from '#lib/server/admin-layout-fixture';

const configuration = vi.hoisted(() => ({ isDemoMode: true }));

vi.mock('#lib/server/config', () => ({ isDemoMode: () => configuration.isDemoMode }));

const { isAdminPreviewAvailable, loadAdminCatalog } = await import('#lib/server/admin');

describe('admin catalog filters', () => {
	const catalog = createAdminLayoutFixture();

	it('combines the owner, status and text filters on songs', () => {
		const everything = filterAdminSongs(catalog.songs, { query: '', owner: '', status: '' });
		const byOwner = filterAdminSongs(catalog.songs, {
			query: '',
			owner: 'María Soler',
			status: ''
		});
		const byGenre = filterAdminSongs(catalog.songs, { query: 'jazz', owner: '', status: '' });
		const noDrafts = filterAdminSongs(catalog.songs, { query: '', owner: '', status: 'draft' });

		expect(everything).toHaveLength(catalog.songs.length);
		expect(byOwner.map((song) => song.title)).toEqual([
			'Luz de la Ciudad',
			'Costa Brava',
			'Ciudad Dormida'
		]);
		expect(byGenre.map((song) => song.title)).toEqual(['Nocturne', 'Blue Hour']);
		expect(noDrafts).toEqual([]);
	});

	it('ignores case and surrounding whitespace in text searches', () => {
		expect(
			filterAdminPlaylists(catalog.playlists, '  SOFT focus ').map((playlist) => playlist.name)
		).toEqual(['Soft Focus']);
		expect(filterAdminAlbums(catalog.albums, 'iris').map((album) => album.title)).toEqual([
			'Parallel Lines'
		]);
		expect(filterAdminUsers(catalog.users, 'zitadel-admin').map((user) => user.name)).toEqual([
			'ZITADEL Admin'
		]);
		expect(filterAdminActivity(catalog.activity, 'corrected')).toHaveLength(1);
	});

	it('lists each song owner once in alphabetical order', () => {
		const owners = listSongOwners([...catalog.songs, ...catalog.songs]);

		expect(owners).toEqual(
			[...new Set(owners)].sort((first, second) => first.localeCompare(second))
		);
		expect(owners).toHaveLength(new Set(catalog.songs.map((song) => song.owner)).size);
	});
});

describe('admin storage summary', () => {
	it('formats decimal sizes with one fraction digit below one hundred units', () => {
		expect(formatStorageSize(0)).toBe('0 B');
		expect(formatStorageSize(999)).toBe('999 B');
		expect(formatStorageSize(1_300_000_000)).toBe('1.3 GB');
		expect(formatStorageSize(100_000_000_000)).toBe('100 GB');
		expect(formatStorageSize(-5)).toBe('0 B');
	});

	it('reports used, free and per-category shares of the capacity', () => {
		const summary = summarizeStorage(createAdminLayoutFixture().storage);

		expect(summary.usedLabel).toBe('46.1 GB');
		expect(summary.freeLabel).toBe('53.9 GB');
		expect(summary.capacityLabel).toBe('100 GB');
		expect(summary.segments.map((segment) => segment.percentOfCapacity)).toEqual([38.6, 6.2, 1.3]);
		expect(summary.segments[0]?.detail).toBe('1,284 files');
		expect(summary.segments[2]?.detail).toBe('');
	});

	it('never reports negative free space or an unbounded segment', () => {
		const summary = summarizeStorage({
			capacityBytes: 1000,
			categories: [
				{ id: 'audio', label: 'Audio', compactLabel: 'Audio', bytes: 4000, fileCount: 1 }
			]
		});

		expect(summary.freeLabel).toBe('0 B');
		expect(summary.segments[0]?.percentOfCapacity).toBe(100);
		expect(summarizeStorage({ capacityBytes: 0, categories: [] }).segments).toEqual([]);
	});
});

describe('admin activity dates', () => {
	it('formats the date in UTC so the server and browser render the same text', () => {
		expect(formatActivityDate('2026-10-21T14:32:00Z')).toBe('Oct 21, 2026, 14:32');
		expect(formatActivityDate('2026-10-20T00:05:00Z')).toBe('Oct 20, 2026, 00:05');
	});

	it('returns an empty label for an invalid timestamp', () => {
		expect(formatActivityDate('not a date')).toBe('');
	});
});

describe('admin preview access', () => {
	beforeEach(() => {
		configuration.isDemoMode = true;
	});

	it('serves the illustrative catalog only in demo mode without a session', () => {
		expect(isAdminPreviewAvailable({ user: null })).toBe(true);
		expect(loadAdminCatalog({ user: null }).songs.length).toBeGreaterThan(0);
	});

	it('answers 404 to a signed-in user even in demo mode', () => {
		expect(isAdminPreviewAvailable({ user: { sub: '1' } })).toBe(false);
		expect(() => loadAdminCatalog({ user: { sub: '1' } })).toThrowError(
			expect.objectContaining({ status: 404 })
		);
	});

	it('answers 404 outside demo mode so production never shows fixtures', () => {
		configuration.isDemoMode = false;

		expect(() => loadAdminCatalog({ user: null })).toThrowError(
			expect.objectContaining({ status: 404 })
		);
	});
});

describe('listAddableCollectionSongs', () => {
	const catalog = createAdminLayoutFixture();

	it('offers only catalog songs that are not already in the collection', () => {
		const playlist = catalog.playlists[0];
		const current = playlist?.songs.slice(0, 3) ?? [];
		const addable = listAddableCollectionSongs(catalog.songs, current);
		const currentTitles = new Set(current.map((song) => song.title));

		expect(addable.length).toBeGreaterThan(0);
		expect(addable.every((song) => !currentTitles.has(song.title))).toBe(true);
	});

	it('offers every catalog song for an empty collection', () => {
		expect(listAddableCollectionSongs(catalog.songs, [])).toHaveLength(catalog.songs.length);
	});
});
