import { error, isHttpError } from '@sveltejs/kit';

import {
	filterAdminActivity,
	filterAdminAlbums,
	filterAdminPlaylists,
	filterAdminSongs,
	filterAdminUsers,
	isPublicationStatus,
	toAdminActivityEntry,
	toAdminAlbum,
	toAdminCollectionSong,
	toAdminPlaylist,
	toAdminSong,
	toAdminStorage,
	toAdminUser
} from '#lib/data/admin';
import { isApiUserId, isUuid } from '#lib/data/ids';
import { GENRES, isGenre, type Genre, type GenreOption } from '#lib/data/upload';
import { createAdminLayoutFixture } from '#lib/server/admin-layout-fixture';
import { unwrapApiResponse, type ApiClient } from '#lib/server/api-client';
import { isIllustrativeRequest } from '#lib/server/demo-session';
import {
	convertItems,
	readPageNumber,
	readSearchText,
	sliceItemPage,
	toItemPage
} from '#lib/server/pagination';
import { loadUploadGenres } from '#lib/server/upload';
import type {
	AdminActivityEntry,
	AdminAlbum,
	AdminCatalog,
	AdminCollectionKind,
	AdminCollectionSong,
	AdminOverview,
	AdminPlaylist,
	AdminPublicationStatus,
	AdminSong,
	AdminUser,
	AdminUserOption
} from '#lib/types/admin';
import type { ItemPage } from '#lib/types/pagination';

const LIST_PAGE_SIZE = 25;
// The illustrative fixtures use text user ids; real ids are validated with isApiUserId before
// they reach the API, so this pattern only keeps the fixture owner filter working.
const FIXTURE_USER_ID_PATTERN = /^[A-Za-z0-9-]{1,64}$/;
// Matches the API limit on owners filtered at once.
const MAX_OWNER_FILTER_COUNT = 50;

type AdminAccess = {
	user: App.Locals['user'];
	isAdministrator: boolean;
};

export type AdminSource =
	{ kind: 'preview'; catalog: AdminCatalog } | { kind: 'api'; api: ApiClient };

type AdminListQuery = {
	search: string;
	pageNumber: number;
};

type AdminSongQuery = AdminListQuery & {
	ownerUserIds: string[];
	genre: Genre | null;
	status: AdminPublicationStatus | null;
};

type AdminList<Query extends AdminListQuery, Item> = {
	fixture: (catalog: AdminCatalog, query: Query) => ItemPage<Item>;
	load: (api: ApiClient, query: Query) => Promise<ItemPage<Item>>;
};

export function resolveAdminSource(access: AdminAccess, createApi: () => ApiClient): AdminSource {
	// The development demo without a session keeps the illustrative fixture.
	if (isIllustrativeRequest(access)) {
		return { kind: 'preview', catalog: createAdminLayoutFixture() };
	}

	// Hide the area from everyone else; the API still authorizes every request on its own.
	if (!access.user || !access.isAdministrator) {
		error(404, 'Not found');
	}

	return { kind: 'api', api: createApi() };
}

export function readAdminListQuery(url: URL): AdminListQuery {
	return { search: readSearchText(url), pageNumber: readPageNumber(url) };
}

export function readAdminSongQuery(url: URL): AdminSongQuery {
	const ownerUserIds = [...new Set(url.searchParams.getAll('owner'))];
	const genre = url.searchParams.get('genre');
	const status = url.searchParams.get('status');

	if (
		ownerUserIds.length > MAX_OWNER_FILTER_COUNT ||
		!ownerUserIds.every((ownerUserId) => FIXTURE_USER_ID_PATTERN.test(ownerUserId))
	) {
		error(400, 'Invalid song owner.');
	}

	if (genre !== null && !isGenre(genre)) {
		error(400, 'Invalid song genre.');
	}

	if (status !== null && !isPublicationStatus(status)) {
		error(400, 'Invalid song status.');
	}

	return { ...readAdminListQuery(url), ownerUserIds, genre, status };
}

export function readApiUserId(value: string): string {
	if (!isApiUserId(value)) {
		error(400, 'Invalid user id.');
	}

	return value;
}

export function readUuid(value: string, message: string): string {
	if (!isUuid(value)) {
		error(400, message);
	}

	return value;
}

function toApiPublicationStatus(status: AdminPublicationStatus) {
	switch (status) {
		case 'published':
			return 'Published' as const;
		case 'draft':
			return 'Draft' as const;
	}
}

export function transformApiData<Result>(transform: () => Result, message: string): Result {
	try {
		return transform();
	} catch (cause) {
		if (isHttpError(cause)) {
			throw cause;
		}

		error(502, message);
	}
}

function listQuery(query: AdminListQuery) {
	return {
		pageNumber: query.pageNumber,
		pageSize: LIST_PAGE_SIZE,
		...(query.search ? { search: query.search } : {})
	};
}

function sliceFixturePage<Item>(items: readonly Item[], query: AdminListQuery): ItemPage<Item> {
	return sliceItemPage(items, { pageNumber: query.pageNumber, pageSize: LIST_PAGE_SIZE });
}

/** One page of an administration list, from the demo fixture or the API. */
async function loadAdminList<Query extends AdminListQuery, Item>(
	source: AdminSource,
	query: Query,
	list: AdminList<Query, Item>
): Promise<ItemPage<Item>> {
	return source.kind === 'preview'
		? list.fixture(source.catalog, query)
		: list.load(source.api, query);
}

const SONG_LIST: AdminList<AdminSongQuery, AdminSong> = {
	fixture(catalog, query) {
		const owners = catalog.users
			.filter((user) => query.ownerUserIds.includes(user.id))
			.map((user) => user.name);
		const songs = filterAdminSongs(catalog.songs, {
			query: query.search,
			owners,
			genre: query.genre,
			status: query.status
		});

		return sliceFixturePage(songs, query);
	},
	async load(api, query) {
		const ownerUserIds = query.ownerUserIds.map(readApiUserId);
		const response = unwrapApiResponse(
			await api.GET('/admin/tracks', {
				params: {
					query: {
						...listQuery(query),
						...(ownerUserIds.length ? { ownerUserId: ownerUserIds } : {}),
						...(query.genre ? { genre: query.genre } : {}),
						...(query.status ? { status: toApiPublicationStatus(query.status) } : {})
					}
				},
				cache: 'no-store'
			})
		);

		return transformApiData(
			() => toItemPage(response, toAdminSong),
			'Musify returned invalid administration songs.'
		);
	}
};

const PLAYLIST_LIST: AdminList<AdminListQuery, AdminPlaylist> = {
	fixture: (catalog, query) =>
		sliceFixturePage(filterAdminPlaylists(catalog.playlists, query.search), query),
	async load(api, query) {
		const response = unwrapApiResponse(
			await api.GET('/admin/playlists', { params: { query: listQuery(query) }, cache: 'no-store' })
		);

		return transformApiData(
			() => toItemPage(response, toAdminPlaylist),
			'Musify returned invalid administration playlists.'
		);
	}
};

const ALBUM_LIST: AdminList<AdminListQuery, AdminAlbum> = {
	fixture: (catalog, query) =>
		sliceFixturePage(filterAdminAlbums(catalog.albums, query.search), query),
	async load(api, query) {
		const response = unwrapApiResponse(
			await api.GET('/admin/albums', { params: { query: listQuery(query) }, cache: 'no-store' })
		);

		return transformApiData(
			() => toItemPage(response, toAdminAlbum),
			'Musify returned invalid administration albums.'
		);
	}
};

const USER_LIST: AdminList<AdminListQuery, AdminUser> = {
	fixture: (catalog, query) =>
		sliceFixturePage(filterAdminUsers(catalog.users, query.search), query),
	async load(api, query) {
		const response = unwrapApiResponse(
			await api.GET('/admin/users', { params: { query: listQuery(query) }, cache: 'no-store' })
		);

		return transformApiData(
			() => toItemPage(response, toAdminUser),
			'Musify returned invalid administration users.'
		);
	}
};

const ACTIVITY_LIST: AdminList<AdminListQuery, AdminActivityEntry> = {
	fixture: (catalog, query) =>
		sliceFixturePage(filterAdminActivity(catalog.activity, query.search), query),
	async load(api, query) {
		const response = unwrapApiResponse(
			await api.GET('/admin/activity', { params: { query: listQuery(query) }, cache: 'no-store' })
		);

		return transformApiData(() => {
			const page = toItemPage(response, toAdminActivityEntry);

			// Entries about resources this client does not show are dropped from their page.
			return {
				...page,
				items: page.items.filter((entry): entry is AdminActivityEntry => entry !== null)
			};
		}, 'Musify returned invalid administration activity.');
	}
};

export function loadAdminSongs(source: AdminSource, query: AdminSongQuery) {
	return loadAdminList(source, query, SONG_LIST);
}

export function loadAdminPlaylists(source: AdminSource, query: AdminListQuery) {
	return loadAdminList(source, query, PLAYLIST_LIST);
}

export function loadAdminAlbums(source: AdminSource, query: AdminListQuery) {
	return loadAdminList(source, query, ALBUM_LIST);
}

export function loadAdminUsers(source: AdminSource, query: AdminListQuery) {
	return loadAdminList(source, query, USER_LIST);
}

export function loadAdminActivity(source: AdminSource, query: AdminListQuery) {
	return loadAdminList(source, query, ACTIVITY_LIST);
}

export async function loadAdminOverview(api: ApiClient): Promise<AdminOverview> {
	const [overview, storage] = await Promise.all([
		api.GET('/admin/overview', { cache: 'no-store' }).then(unwrapApiResponse),
		api.GET('/admin/storage', { cache: 'no-store' }).then(unwrapApiResponse)
	]);

	return transformApiData(
		() => ({
			totals: {
				songs: Number(overview.trackCount),
				playlists: Number(overview.playListCount),
				albums: Number(overview.albumCount)
			},
			activity: convertItems(overview.recentActivity, toAdminActivityEntry).filter(
				(entry): entry is AdminActivityEntry => entry !== null
			),
			storage: toAdminStorage(storage)
		}),
		'Musify returned an invalid administration overview.'
	);
}

/** Songs of one playlist or album, loaded when an administrator opens its editor. */
export async function loadAdminCollectionSongs(
	source: AdminSource,
	collection: { kind: AdminCollectionKind; id: string }
): Promise<AdminCollectionSong[]> {
	if (source.kind === 'preview') {
		const songs = source.catalog.collectionSongs[collection.id];

		if (!songs) {
			error(404, 'Not found');
		}

		return songs;
	}

	const id = readUuid(collection.id, 'Invalid collection id.');
	const { api } = source;
	let result;

	switch (collection.kind) {
		case 'playlist':
			result = await api.GET('/admin/playlists/{playlistId}/tracks', {
				params: { path: { playlistId: id } },
				cache: 'no-store'
			});
			break;
		case 'album':
			result = await api.GET('/admin/albums/{albumId}/tracks', {
				params: { path: { albumId: id } },
				cache: 'no-store'
			});
			break;
	}

	const response = unwrapApiResponse(result);

	return transformApiData(
		() => convertItems(response.tracks, toAdminCollectionSong),
		'Musify returned invalid collection songs.'
	);
}

/** The account a song filter names, so the picker can show it without listing every user. */
export async function loadAdminUserOption(
	source: AdminSource,
	userId: string
): Promise<AdminUserOption> {
	if (source.kind === 'preview') {
		const user = source.catalog.users.find((candidate) => candidate.id === userId);

		if (!user) {
			error(404, 'Song owner not found.');
		}

		return { id: user.id, name: user.name };
	}

	const id = readApiUserId(userId);
	const user = unwrapApiResponse(
		await source.api.GET('/users/{id}', { params: { path: { id } }, cache: 'no-store' })
	);

	if (user?.id !== id || typeof user.name !== 'string' || !user.name.trim()) {
		error(502, 'Musify returned an invalid song owner.');
	}

	return { id: user.id, name: user.name };
}

/** The genres a song editor offers, with the pairs the API rejects together. */
export async function loadAdminGenreOptions(source: AdminSource): Promise<GenreOption[]> {
	// The illustrative catalog has no API, so every genre is offered without conflicts.
	if (source.kind === 'preview') {
		return GENRES.map((genre) => ({ genre, incompatibleWith: [] }));
	}

	return loadUploadGenres(source.api);
}
