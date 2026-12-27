import { afterEach, describe, expect, it, vi } from 'vitest';

import {
	toFeaturedPlaylist,
	toMixCollection,
	toMixTracks,
	toPlaylistCollection
} from '#lib/data/home';
import {
	loadAdminActivity,
	loadAdminAlbums,
	loadAdminCollectionSongs,
	loadAdminOverview,
	loadAdminPlaylists,
	loadAdminSongs,
	loadAdminUsers
} from '#lib/server/admin';
import { loadAlbumDetails, loadUserAlbums } from '#lib/server/albums';
import { createTypedApiClient } from '#lib/server/api-client';
import { answerDemoRequest } from '#lib/server/demo-api';
import { DEMO_USER } from '#lib/server/demo-session';
import { loadSearchResults } from '#lib/server/discovery-search';
import { loadHomeData } from '#lib/server/home';
import { loadLikedTrackIds, loadLikedTracks } from '#lib/server/library';
import { loadCreatedSongs, loadUserMusicPage } from '#lib/server/music';
import { loadNotificationPage, loadUnreadCount } from '#lib/server/notifications';
import { createPlaylist, loadPlaylistDetails, loadUserPlaylists } from '#lib/server/playlists';
import { loadProfile } from '#lib/server/profile';
import { loadTrackCoauthors } from '#lib/server/tracks';
import { loadUploadGenres } from '#lib/server/upload';

vi.mock('#lib/server/config', () => ({ getApiBaseUrl: () => 'http://demo-api.invalid' }));

const api = createTypedApiClient({
	baseUrl: 'http://demo-api.invalid',
	fetch: (input, init) => answerDemoRequest(new Request(input, init))
});
const adminQuery = { search: '', pageNumber: 1 };
const { signal } = new AbortController();

describe('Demo API', () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it('feeds every loader of the app with answers they accept in full', async () => {
		// A sample item that breaks the contract would be left out with a warning.
		const warn = vi.spyOn(console, 'warn');
		const home = await loadHomeData({ api, userId: DEMO_USER.sub });
		const playlists = await loadUserPlaylists(api, { userId: DEMO_USER.sub });
		const albums = await loadUserAlbums(api, { userId: DEMO_USER.sub });
		const music = await loadUserMusicPage(api, DEMO_USER.sub, {
			search: '',
			genre: null,
			audioStatus: null,
			pageNumber: 1
		});
		const profile = await loadProfile(api, '1004', DEMO_USER.sub);
		const lists = await Promise.all([
			loadLikedTracks(api),
			loadCreatedSongs(api, '1004').then(({ tracks }) => tracks),
			loadPlaylistDetails(api, playlists[0]?.id ?? '').then(({ tracks }) => tracks),
			loadAlbumDetails(api, albums[0]?.id ?? '').then(({ tracks }) => tracks),
			loadTrackCoauthors(api, music.items[0]?.id ?? ''),
			loadNotificationPage(api, 1, signal).then(({ items }) => items),
			loadUploadGenres(api),
			loadAdminSongs(api, { ...adminQuery, ownerUserIds: [], genre: null, status: null }).then(
				({ items }) => items
			),
			loadAdminUsers(api, adminQuery).then(({ items }) => items),
			loadAdminActivity(api, adminQuery).then(({ items }) => items),
			loadAdminOverview(api).then(({ activity }) => activity),
			loadAdminPlaylists(api, adminQuery).then(({ items }) =>
				loadAdminCollectionSongs(api, { kind: 'playlist', id: items[0]?.id ?? '' })
			),
			loadAdminAlbums(api, adminQuery).then(({ items }) =>
				loadAdminCollectionSongs(api, { kind: 'album', id: items[0]?.id ?? '' })
			)
		]);

		expect(home.mixes.map((mix) => toMixCollection(mix).title)).toEqual([
			'Discovery',
			'Your daily mix'
		]);
		expect(home.mixes.flatMap(toMixTracks)).toHaveLength(6);
		expect(home.playlists.map(toPlaylistCollection)).toHaveLength(3);
		expect(home.featured && toFeaturedPlaylist(home.featured).mostPlayedTracks).toHaveLength(5);
		expect(profile.playlists.length && profile.tracks.length && profile.albums.length).toBeTruthy();
		expect(lists.map((list) => list.length)).not.toContain(0);
		expect(warn).not.toHaveBeenCalled();
	});

	it('searches songs, albums, playlists and users by the typed words', async () => {
		const { overview, counts } = await loadSearchResults(api, {
			category: 'all',
			query: 'midnight',
			pageNumber: 1
		});

		expect(overview?.topResult?.title).toBe('Midnight City');
		expect(counts).toMatchObject({ albums: 3, playlists: 0, users: 3 });

		const playlists = await loadSearchResults(api, {
			category: 'playlists',
			query: 'summer',
			pageNumber: 1
		});
		expect(playlists.playlistSearch?.playlists).toMatchObject([
			{ name: 'Summer Route', ownerName: 'Marina Solís' }
		]);
	});

	it('keeps favorites and read notifications while the server runs', async () => {
		const [trackId = ''] = await loadLikedTrackIds(api);
		const toggle = () => api.POST('/likes/toggle', { body: { trackId } });

		expect((await toggle()).data).toBe(false);
		expect(await loadLikedTrackIds(api)).not.toContain(trackId);
		expect((await toggle()).data).toBe(true);
		expect(await loadLikedTrackIds(api)).toContain(trackId);

		await api.POST('/notifications/read-all');
		expect(await loadUnreadCount(api, signal)).toBe(0);
	});

	it('refuses any other change, as nothing can be saved', async () => {
		await expect(
			createPlaylist(api, {
				name: 'New playlist',
				description: null,
				visibility: 'Private',
				pictureIntentId: null
			})
		).rejects.toMatchObject({ status: 403 });
	});
});
