import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
	filterAdminActivity,
	filterAdminAlbums,
	filterAdminPlaylists,
	filterAdminSongs,
	describeAdminCover,
	filterAdminUsers,
	formatActivityDate,
	formatStorageSize,
	isAdminSongPlayable,
	listAddableCollectionSongs,
	toAdminCoverSrc,
	toAdminPlaybackTrack,
	toAdminCollectionCandidate,
	summarizeStorage
} from '#lib/data/admin';
import { createAdminLayoutFixture } from '#lib/server/admin-layout-fixture';
import { createTypedApiClient } from '#lib/server/api-client';
import { hasAdministratorRole } from '#lib/server/roles';

const configuration = vi.hoisted(() => ({ isDemoMode: true }));

vi.mock('#lib/server/config', () => ({ isDemoMode: () => configuration.isDemoMode }));

const {
	loadAdminOverview,
	loadAdminCollectionSongs,
	loadAdminActivity,
	loadAdminPlaylists,
	loadAdminSongs,
	loadAdminUserOption,
	loadAdminUsers,
	readAdminSongQuery,
	resolveAdminSource
} = await import('#lib/server/admin');
const {
	changeAdminAlbum,
	changeAdminPlaylist,
	changeAdminSong,
	deleteAdminResource,
	readAdminResource
} = await import('#lib/server/admin-mutations');
const { isIllustrativeRequest } = await import('#lib/server/demo-session');

describe('admin catalog filters', () => {
	const catalog = createAdminLayoutFixture();

	it('combines the owner, genre, status and text filters on songs', () => {
		const noFilters = { query: '', owners: [], genre: null, status: null } as const;
		const everything = filterAdminSongs(catalog.songs, noFilters);
		const byOwner = filterAdminSongs(catalog.songs, { ...noFilters, owners: ['María Soler'] });
		const byOwners = filterAdminSongs(catalog.songs, {
			...noFilters,
			owners: ['María Soler', 'Liam Park']
		});
		const byGenre = filterAdminSongs(catalog.songs, { ...noFilters, query: 'jazz' });
		const byGenreFilter = filterAdminSongs(catalog.songs, { ...noFilters, genre: 'Jazz' });
		const noDrafts = filterAdminSongs(catalog.songs, { ...noFilters, status: 'draft' });

		expect(everything).toHaveLength(catalog.songs.length);
		expect(byOwner.map((song) => song.title)).toEqual([
			'Luz de la Ciudad',
			'Costa Brava',
			'Ciudad Dormida'
		]);
		expect(byOwners.length).toBeGreaterThan(byOwner.length);
		expect(byOwners.every((song) => ['María Soler', 'Liam Park'].includes(song.owner))).toBe(true);
		expect(byGenre.map((song) => song.title)).toEqual(['Nocturne', 'Blue Hour']);
		expect(byGenreFilter.map((song) => song.title)).toEqual(['Nocturne', 'Blue Hour']);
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
		expect(formatActivityDate('2026-01-02T03:04:05+02:00')).toBe('Jan 2, 2026, 01:04');
	});
});

describe('admin catalog access', () => {
	const createApi = vi.fn(() => {
		throw new Error('The API must not be called.');
	});

	beforeEach(() => {
		configuration.isDemoMode = true;
		createApi.mockClear();
	});

	it('serves the illustrative catalog only in demo mode without a session', async () => {
		const source = resolveAdminSource({ user: null, isAdministrator: false }, createApi);

		expect(isIllustrativeRequest({ user: null })).toBe(true);
		expect(source.kind === 'preview' && source.catalog.songs.length).toBeGreaterThan(0);
		expect(createApi).not.toHaveBeenCalled();
	});

	it('answers 404 to a signed-in user without the administrator role', async () => {
		configuration.isDemoMode = false;

		expect(() =>
			resolveAdminSource(
				{ user: { sub: '1', name: 'User', email: '', picture: '' }, isAdministrator: false },
				createApi
			)
		).toThrow(expect.objectContaining({ status: 404 }));
		expect(createApi).not.toHaveBeenCalled();
	});

	it('answers 404 outside demo mode without a session so production never shows fixtures', async () => {
		configuration.isDemoMode = false;

		expect(() => resolveAdminSource({ user: null, isAdministrator: false }, createApi)).toThrow(
			expect.objectContaining({ status: 404 })
		);
	});

	it('loads the real catalog for an administrator', async () => {
		configuration.isDemoMode = false;
		const page = <Item>(items: Item[]) => ({
			items,
			pageNumber: 1,
			pageSize: 100,
			pageCount: 1,
			totalItemCount: items.length,
			hasNextPage: false,
			hasPreviousPage: false
		});
		const responses: Record<string, unknown> = {
			'/admin/overview': {
				trackCount: 1,
				playListCount: 1,
				albumCount: 0,
				recentActivity: [
					{
						id: 'activity-1',
						actorUserId: '7',
						actorName: 'Ana',
						resourceKind: 'Track',
						resourceId: 'track-1',
						resourceName: 'Real Song',
						change: 'Deleted',
						reason: 'Duplicate',
						occurredAt: '2026-11-02T10:00:00Z'
					}
				]
			},
			'/admin/tracks': page([
				{
					id: 'track-1',
					title: 'Real Song',
					ownerUserId: '7',
					ownerName: 'Ana',
					tags: ['Pop'],
					duration: 180,
					audioStatus: 'Completed',
					lifeCycleStatus: 'Active',
					createdAt: '2026-11-01T00:00:00Z',
					updatedAt: '2026-11-01T00:00:00Z',
					coAuthors: [{ userId: '8', name: 'Ben' }]
				}
			]),
			'/admin/playlists': page([
				{
					id: '0b9f5e1c-6a4d-4c1e-9f0a-3d2b7c8e9a10',
					name: 'Mix',
					description: null,
					ownerUserId: '7',
					ownerName: 'Ana',
					visibility: 'Private',
					trackCount: 1,
					lifeCycleStatus: 'Active',
					createdAt: '2026-11-01T00:00:00Z',
					updatedAt: '2026-11-01T00:00:00Z',
					coAuthors: []
				}
			]),
			'/admin/playlists/{playlistId}/tracks': {
				tracks: [
					{ id: 'track-1', title: 'Real Song', ownerUserId: '7', ownerName: 'Ana', duration: 180 }
				]
			},
			'/admin/albums': page([]),
			'/admin/users': page([
				{
					id: '7',
					name: 'Ana',
					firstName: null,
					secondName: null,
					profilePictureUrl: null,
					role: 'Administrator',
					createdAt: '2026-11-01T00:00:00Z',
					updatedAt: '2026-11-01T00:00:00Z'
				}
			]),
			'/admin/activity': page([
				{
					id: 'activity-1',
					actorUserId: '7',
					actorName: 'Ana',
					resourceKind: 'Track',
					resourceId: 'track-1',
					resourceName: 'Real Song',
					change: 'Deleted',
					reason: 'Duplicate',
					occurredAt: '2026-11-02T10:00:00Z'
				}
			]),
			'/admin/storage': {
				capacityBytes: 1000,
				usedBytes: 600,
				audioBytes: 500,
				imageBytes: 80,
				metadataBytes: 20,
				measuredAt: '2026-11-02T10:00:00Z',
				audioFileCount: '3',
				imageFileCount: 2,
				metadataFileCount: null
			}
		};
		const api = createTypedApiClient({
			baseUrl: 'https://api.example',
			accessToken: 'admin-token',
			fetch: (input) => {
				const { pathname } = new URL(input instanceof Request ? input.url : String(input));
				const key = pathname.startsWith('/admin/playlists/')
					? '/admin/playlists/{playlistId}/tracks'
					: pathname;

				return Promise.resolve(Response.json(responses[key]));
			}
		});

		const source = resolveAdminSource({ user: { sub: '7' }, isAdministrator: true }, () => api);
		if (source.kind !== 'api') {
			throw new Error('Expected the API source.');
		}

		const [overview, songPage, playlistPage, playlistSongs, userPage] = await Promise.all([
			loadAdminOverview(source.api),
			loadAdminSongs(source, {
				search: '',
				ownerUserIds: [],
				genre: null,
				status: null,
				pageNumber: 1
			}),
			loadAdminPlaylists(source, { search: '', pageNumber: 1 }),
			loadAdminCollectionSongs(source, {
				kind: 'playlist',
				id: '0b9f5e1c-6a4d-4c1e-9f0a-3d2b7c8e9a10'
			}),
			loadAdminUsers(source, { search: '', pageNumber: 1 })
		]);

		expect(overview.totals).toEqual({ songs: 1, playlists: 1, albums: 0 });
		expect(songPage).toMatchObject({ pageNumber: 1, totalItemCount: 1 });
		expect(songPage.items).toEqual([
			expect.objectContaining({
				title: 'Real Song',
				owner: 'Ana',
				contributors: ['Ana', 'Ben'],
				status: 'published',
				durationSeconds: 180
			})
		]);
		expect(playlistPage.items[0]).toMatchObject({ visibility: 'private', songCount: 1 });
		expect(playlistSongs.map((song) => song.title)).toEqual(['Real Song']);
		expect(userPage.items[0]?.role).toBe('administrator');
		expect(overview.activity[0]).toMatchObject({ change: 'Song deleted', resourceKind: 'song' });
		expect(overview.storage.categories.map((category) => category.bytes)).toEqual([500, 80, 20]);
		expect(overview.storage.categories.map((category) => category.fileCount)).toEqual([3, 2, null]);
	});

	it('requests one filtered song page instead of the whole catalog', async () => {
		configuration.isDemoMode = false;
		const requests: URL[] = [];
		const api = createTypedApiClient({
			baseUrl: 'https://api.example',
			fetch: (input) => {
				requests.push(new URL(input instanceof Request ? input.url : String(input)));

				return Promise.resolve(
					Response.json({
						items: [],
						pageNumber: 3,
						pageSize: 25,
						pageCount: 3,
						totalItemCount: 60,
						hasNextPage: false,
						hasPreviousPage: true
					})
				);
			}
		});
		const query = readAdminSongQuery(
			new URL(
				'https://musify.example/admin/songs?q=%20blue%20&owner=7&owner=9&genre=Jazz&status=draft&page=3'
			)
		);

		const songPage = await loadAdminSongs({ kind: 'api', api }, query);

		expect(requests).toHaveLength(1);
		expect(requests[0]?.searchParams.getAll('ownerUserId')).toEqual(['7', '9']);
		expect(Object.fromEntries(requests[0]?.searchParams ?? [])).toEqual({
			search: 'blue',
			ownerUserId: '9',
			genre: 'Jazz',
			status: 'Draft',
			pageNumber: '3',
			pageSize: '25'
		});
		expect(songPage).toEqual({ items: [], pageNumber: 3, pageSize: 25, totalItemCount: 60 });
	});

	it.each(['page=0', 'page=abc', 'owner=a%20b', 'owner=../7', 'genre=Polka', 'status=Draft'])(
		'rejects the invalid song query %s',
		(search) => {
			expect(() =>
				readAdminSongQuery(new URL(`https://musify.example/admin/songs?${search}`))
			).toThrow(expect.objectContaining({ status: 400 }));
		}
	);
});

describe('admin users and activity', () => {
	function createRecordingApi(body: unknown) {
		const requests: URL[] = [];
		const api = createTypedApiClient({
			baseUrl: 'https://api.example',
			fetch: (input) => {
				requests.push(new URL(input instanceof Request ? input.url : String(input)));

				return Promise.resolve(Response.json(body));
			}
		});

		return { api, requests };
	}

	function pageOf(items: unknown[]) {
		return { items, pageNumber: 1, pageSize: 25, totalItemCount: items.length };
	}

	beforeEach(() => {
		configuration.isDemoMode = false;
	});

	it('requests one searched page of users', async () => {
		const { api, requests } = createRecordingApi(
			pageOf([
				{
					id: '7',
					name: 'Ana',
					firstName: null,
					secondName: null,
					profilePictureUrl: null,
					role: 'Listener',
					createdAt: '2026-11-01T00:00:00Z',
					updatedAt: '2026-11-01T00:00:00Z'
				}
			])
		);

		const userPage = await loadAdminUsers({ kind: 'api', api }, { search: 'an', pageNumber: 1 });

		expect(requests.map((url) => `${url.pathname}${url.search}`)).toEqual([
			'/admin/users?pageNumber=1&pageSize=25&search=an'
		]);
		expect(userPage.items).toEqual([{ id: '7', name: 'Ana', account: '7', role: 'listener' }]);
	});

	it('requests one activity page and drops entries about unknown resources', async () => {
		const entry = {
			id: 'activity-1',
			actorUserId: '7',
			actorName: 'Ana',
			resourceKind: 'Track',
			resourceId: 'track-1',
			resourceName: 'Real Song',
			change: 'Deleted',
			reason: 'Duplicate',
			occurredAt: '2026-11-02T10:00:00Z'
		};
		const { api, requests } = createRecordingApi(
			pageOf([entry, { ...entry, id: 'activity-2', resourceKind: 'Unknown' }])
		);

		const activityPage = await loadAdminActivity(
			{ kind: 'api', api },
			{ search: 'song', pageNumber: 1 }
		);

		expect(requests[0]?.searchParams.get('search')).toBe('song');
		expect(activityPage.items.map((item) => item.id)).toEqual(['activity-1']);
		expect(activityPage.totalItemCount).toBe(2);
	});

	it('rejects a non-numeric song owner before calling the API', async () => {
		const { api, requests } = createRecordingApi(pageOf([]));

		await expect(
			loadAdminSongs(
				{ kind: 'api', api },
				{
					search: '',
					ownerUserIds: ['illustrative-admin-user-1'],
					genre: null,
					status: null,
					pageNumber: 1
				}
			)
		).rejects.toMatchObject({ status: 400 });
		expect(requests).toEqual([]);
	});

	it('rejects an owner lookup that returns a different account', async () => {
		const { api } = createRecordingApi({ id: '8', name: 'Ben' });

		await expect(loadAdminUserOption({ kind: 'api', api }, '7')).rejects.toMatchObject({
			status: 502
		});
	});
});

describe('admin collection songs', () => {
	const createApi = vi.fn(() => {
		throw new Error('The API must not be called.');
	});

	beforeEach(() => {
		configuration.isDemoMode = true;
		createApi.mockClear();
	});

	it('offers only candidates that are not already in the collection', () => {
		const candidates = createAdminLayoutFixture().songs.map(toAdminCollectionCandidate);
		const current = candidates.slice(0, 3);
		const addable = listAddableCollectionSongs(candidates, current);

		expect(addable).toHaveLength(candidates.length - current.length);
		expect(addable.some((song) => current.some((item) => item.id === song.id))).toBe(false);
	});

	it('serves illustrative collection songs only in the demo preview', async () => {
		const catalog = createAdminLayoutFixture();
		const playlist = catalog.playlists[0];
		const source = resolveAdminSource({ user: null, isAdministrator: false }, createApi);

		const songs = await loadAdminCollectionSongs(source, {
			kind: 'playlist',
			id: playlist?.id ?? ''
		});

		expect(songs).toHaveLength(playlist?.songCount ?? -1);
		expect(createApi).not.toHaveBeenCalled();
	});

	it('rejects a collection id that is not a UUID before calling the API', async () => {
		const fetch = vi.fn();
		const source = {
			kind: 'api' as const,
			api: createTypedApiClient({ baseUrl: 'https://api.example', fetch })
		};

		await expect(
			loadAdminCollectionSongs(source, { kind: 'album', id: '../users' })
		).rejects.toMatchObject({ status: 400 });
		expect(fetch).not.toHaveBeenCalled();
	});

	it('requests one filtered playlist page', async () => {
		const requests: URL[] = [];
		const api = createTypedApiClient({
			baseUrl: 'https://api.example',
			fetch: (input) => {
				requests.push(new URL(input instanceof Request ? input.url : String(input)));

				return Promise.resolve(
					Response.json({ items: [], pageNumber: 2, pageSize: 25, totalItemCount: 30 })
				);
			}
		});

		const playlistPage = await loadAdminPlaylists(
			{ kind: 'api', api },
			{ search: 'mix', pageNumber: 2 }
		);

		expect(requests.map((url) => `${url.pathname}${url.search}`)).toEqual([
			'/admin/playlists?pageNumber=2&pageSize=25&search=mix'
		]);
		expect(playlistPage.totalItemCount).toBe(30);
	});
});

describe('hasAdministratorRole', () => {
	function token(payload: unknown) {
		const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');

		return `${encode({ alg: 'RS256' })}.${encode(payload)}.signature`;
	}

	it('reads the administrator key of the Zitadel project roles claim', () => {
		expect(
			hasAdministratorRole(
				token({ 'urn:zitadel:iam:org:project:roles': { administrator: { '1': 'musify' } } })
			)
		).toBe(true);
	});

	it('denies tokens without the role, with another role, or that are not JWTs', () => {
		expect(hasAdministratorRole(null)).toBe(false);
		expect(hasAdministratorRole('opaque-token')).toBe(false);
		expect(hasAdministratorRole(token({ sub: '1' }))).toBe(false);
		expect(
			hasAdministratorRole(token({ 'urn:zitadel:iam:org:project:roles': { listener: {} } }))
		).toBe(false);
		expect(
			hasAdministratorRole(token({ 'urn:zitadel:iam:org:project:roles': ['administrator'] }))
		).toBe(false);
	});
});

describe('admin playback', () => {
	const song = createAdminLayoutFixture().songs[0];

	it('plays only published songs, the ones the API can stream', () => {
		if (!song) {
			throw new Error('The fixture has no songs.');
		}

		expect(isAdminSongPlayable({ ...song, status: 'published' })).toBe(true);
		expect(isAdminSongPlayable({ ...song, status: 'draft' })).toBe(false);
	});

	it('hands the player the song with its owner as artist and its cover route', () => {
		if (!song) {
			throw new Error('The fixture has no songs.');
		}

		expect(toAdminPlaybackTrack({ ...song, id: 'track 1' })).toEqual({
			id: 'track 1',
			title: song.title,
			artist: song.owner,
			coverSrc: '/api/tracks/track%201/cover?size=medium',
			durationSeconds: song.durationSeconds
		});
	});
});

describe('describeAdminCover', () => {
	it('keeps illustrative ids away from the artwork route', () => {
		expect(describeAdminCover({ kind: 'song', id: 'x', isIllustrative: true })).toBeUndefined();
		expect(describeAdminCover({ kind: 'song', id: 'id 1', isIllustrative: false })).toBe(
			toAdminCoverSrc('song', 'id 1')
		);
	});
});

describe('toAdminCoverSrc', () => {
	it.each([
		['song', '/api/tracks/id%201/cover?size=small'],
		['playlist', '/api/playlists/id%201/cover?size=small'],
		['album', '/api/albums/id%201/cover?size=small']
	] as const)('points a %s at its artwork route', (kind, src) => {
		expect(toAdminCoverSrc(kind, 'id 1')).toBe(src);
	});
});

describe('admin changes', () => {
	const PLAYLIST_ID = '0d6f1b2a-3c4d-4e5f-8a9b-0c1d2e3f4a5b';
	const TRACK_ID = '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d';

	type RecordedRequest = { method: string; url: URL; body: unknown };

	function createRecordingApi(response: Response | ((request: RecordedRequest) => Response)) {
		const requests: RecordedRequest[] = [];
		const api = createTypedApiClient({
			baseUrl: 'https://api.example',
			fetch: async (input) => {
				const request = input instanceof Request ? input : new Request(String(input));
				const text = await request.text();

				const recorded = {
					method: request.method,
					url: new URL(request.url),
					body: text ? JSON.parse(text) : null
				};

				requests.push(recorded);

				return typeof response === 'function' ? response(recorded) : response.clone();
			}
		});

		return { source: { kind: 'api' as const, api }, requests };
	}

	const changedPlaylist = {
		id: PLAYLIST_ID,
		name: 'Night drive',
		description: null,
		ownerUserId: '42',
		ownerName: 'Ana',
		visibility: 'Private',
		trackCount: 1,
		createdAt: '2026-11-01T00:00:00Z',
		updatedAt: '2026-11-02T00:00:00Z',
		coAuthors: []
	};

	const changedTrack = {
		id: TRACK_ID,
		title: 'Night drive',
		ownerUserId: '42',
		ownerName: 'Ana',
		tags: ['Pop', 'Indie'],
		duration: 200,
		audioStatus: 'Completed',
		lifeCycleStatus: 'Active',
		createdAt: '2026-11-01T00:00:00Z',
		updatedAt: '2026-11-02T00:00:00Z',
		coAuthors: []
	};

	// Co-author removals answer 204; the change itself answers with the changed resource.
	function answerChange(item: unknown) {
		return (request: RecordedRequest) =>
			request.method === 'POST' ? new Response(null, { status: 204 }) : Response.json(item);
	}

	it('removes the chosen co-authors with the reason before saving the song genres', async () => {
		const { source, requests } = createRecordingApi(answerChange(changedTrack));

		const changed = await changeAdminSong(source, TRACK_ID, {
			ownerUserId: '5',
			title: ' Night drive ',
			genres: ['Pop', 'Indie'],
			removedCoAuthorUserIds: ['77'],
			reason: ' Requested by the owner '
		});

		expect(requests.map((request) => `${request.method} ${request.url.pathname}`)).toEqual([
			`POST /admin/tracks/${TRACK_ID}/co-authors/77/removal`,
			`PUT /admin/tracks/${TRACK_ID}`
		]);
		expect(requests[0]?.body).toEqual({ reason: 'Requested by the owner' });
		expect(requests[1]?.body).toEqual({
			ownerUserId: '5',
			title: 'Night drive',
			tags: ['Pop', 'Indie'],
			reason: 'Requested by the owner'
		});
		expect(changed).toMatchObject({ genres: ['Pop', 'Indie'], coAuthors: [] });
	});

	it('stops before saving when a co-author cannot be removed', async () => {
		const { source, requests } = createRecordingApi((request) =>
			request.method === 'POST' ? new Response(null, { status: 404 }) : Response.json(changedTrack)
		);

		await expect(
			changeAdminSong(source, TRACK_ID, {
				ownerUserId: '5',
				title: 'Night drive',
				genres: ['Pop'],
				removedCoAuthorUserIds: ['77'],
				reason: 'Spam'
			})
		).rejects.toMatchObject({ status: 404 });
		expect(requests.map((request) => request.method)).toEqual(['POST']);
	});

	it('rejects a song change without an author before calling the API', async () => {
		const { source, requests } = createRecordingApi(answerChange(changedTrack));

		await expect(
			changeAdminSong(source, TRACK_ID, {
				title: 'Night drive',
				genres: ['Pop'],
				removedCoAuthorUserIds: [],
				reason: 'Spam'
			})
		).rejects.toMatchObject({ status: 400 });
		expect(requests).toHaveLength(0);
	});

	it('rejects an invalid co-author or genre before calling the API', async () => {
		const { source, requests } = createRecordingApi(answerChange(changedTrack));

		await expect(
			changeAdminSong(source, TRACK_ID, {
				ownerUserId: '5',
				title: 'Night drive',
				genres: ['Pop'],
				removedCoAuthorUserIds: ['not-a-user'],
				reason: 'Spam'
			})
		).rejects.toMatchObject({ status: 400 });
		await expect(
			changeAdminSong(source, TRACK_ID, {
				ownerUserId: '5',
				title: 'Night drive',
				genres: ['NotAGenre'],
				removedCoAuthorUserIds: [],
				reason: 'Spam'
			})
		).rejects.toMatchObject({ status: 400 });
		expect(requests).toHaveLength(0);
	});

	it('removes playlist co-authors before saving the playlist', async () => {
		const { source, requests } = createRecordingApi(answerChange(changedPlaylist));

		await changeAdminPlaylist(source, PLAYLIST_ID, {
			ownerUserId: '42',
			name: 'Night drive',
			description: null,
			visibility: 'private',
			trackIds: [],
			removedCoAuthorUserIds: ['77', '78'],
			reason: 'Left the project'
		});

		expect(requests.map((request) => `${request.method} ${request.url.pathname}`)).toEqual([
			`POST /admin/playlists/${PLAYLIST_ID}/co-authors/77/removal`,
			`POST /admin/playlists/${PLAYLIST_ID}/co-authors/78/removal`,
			`PUT /admin/playlists/${PLAYLIST_ID}`
		]);
	});

	it('sends every editable playlist field in the API format', async () => {
		const { source, requests } = createRecordingApi(Response.json(changedPlaylist));

		const changed = await changeAdminPlaylist(source, PLAYLIST_ID, {
			ownerUserId: '42',
			name: ' Night drive ',
			description: '  ',
			visibility: 'private',
			trackIds: [TRACK_ID],
			removedCoAuthorUserIds: [],
			reason: ' Spam report '
		});

		expect(requests).toHaveLength(1);
		expect(requests[0]?.method).toBe('PUT');
		expect(requests[0]?.url.pathname).toBe(`/admin/playlists/${PLAYLIST_ID}`);
		expect(requests[0]?.body).toEqual({
			ownerUserId: '42',
			name: 'Night drive',
			description: null,
			visibility: 'Private',
			trackIds: [TRACK_ID],
			reason: 'Spam report'
		});
		expect(changed).toMatchObject({ id: PLAYLIST_ID, owner: 'Ana', visibility: 'private' });
	});

	it('keeps the album release year the editor does not show', async () => {
		const { source, requests } = createRecordingApi(
			Response.json({
				id: PLAYLIST_ID,
				title: 'Echoes',
				description: null,
				releaseYear: 2024,
				ownerUserId: '42',
				ownerName: 'Ana',
				trackCount: 0,
				lifeCycleStatus: 'Active',
				createdAt: '2026-11-01T00:00:00Z',
				updatedAt: '2026-11-02T00:00:00Z'
			})
		);

		const changed = await changeAdminAlbum(source, PLAYLIST_ID, {
			ownerUserId: '42',
			title: 'Echoes',
			description: null,
			releaseYear: 2024,
			trackIds: [],
			reason: 'Typo in the title'
		});

		expect(requests[0]?.body).toMatchObject({ ownerUserId: '42', releaseYear: 2024, trackIds: [] });
		expect(changed).toMatchObject({ releaseYear: 2024, ownerUserId: '42' });
	});

	it('rejects an album change without an author before calling the API', async () => {
		const { source, requests } = createRecordingApi(Response.json(changedPlaylist));

		await expect(
			changeAdminAlbum(source, PLAYLIST_ID, {
				title: 'Echoes',
				description: null,
				releaseYear: 2024,
				trackIds: [],
				reason: 'Typo in the title'
			})
		).rejects.toMatchObject({ status: 400 });
		expect(requests).toHaveLength(0);
	});

	it('rejects a change without a reason before calling the API', async () => {
		const { source, requests } = createRecordingApi(Response.json(changedPlaylist));

		await expect(
			changeAdminPlaylist(source, PLAYLIST_ID, {
				ownerUserId: '42',
				name: 'Night drive',
				description: null,
				visibility: 'public',
				trackIds: [],
				removedCoAuthorUserIds: [],
				reason: '   '
			})
		).rejects.toMatchObject({ status: 400 });
		expect(requests).toHaveLength(0);
	});

	it('never saves illustrative changes', async () => {
		const source = { kind: 'preview' as const, catalog: createAdminLayoutFixture() };

		await expect(
			deleteAdminResource(source, { kind: 'song', id: TRACK_ID }, { reason: 'Spam' })
		).rejects.toMatchObject({ status: 403 });
	});

	it('records the deletion reason and reports the API failure status', async () => {
		const deleted = createRecordingApi(new Response(null, { status: 204 }));

		await deleteAdminResource(
			deleted.source,
			{ kind: 'album', id: PLAYLIST_ID },
			{ reason: ' Duplicate ' }
		);

		expect(deleted.requests[0]?.method).toBe('POST');
		expect(deleted.requests[0]?.url.pathname).toBe(`/admin/albums/${PLAYLIST_ID}/deletion`);
		expect(deleted.requests[0]?.body).toEqual({ reason: 'Duplicate' });

		const missing = createRecordingApi(new Response(null, { status: 404 }));

		await expect(
			deleteAdminResource(missing.source, { kind: 'song', id: TRACK_ID }, { reason: 'Spam' })
		).rejects.toMatchObject({ status: 404 });
	});

	it('only accepts the administration routes of songs, playlists and albums', () => {
		expect(readAdminResource({ kind: 'tracks', id: TRACK_ID })).toEqual({
			kind: 'song',
			id: TRACK_ID
		});
		expect(() => readAdminResource({ kind: 'users', id: TRACK_ID })).toThrow();
		expect(() => readAdminResource({ kind: 'albums', id: 'not-a-guid' })).toThrow();
	});
});
