import { error, isHttpError } from '@sveltejs/kit';

import {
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
import { isGenre, type Genre } from '#lib/data/upload';
import { createApiClient } from '#lib/server/api';
import { unwrapApiResponse, type ApiClient } from '#lib/server/api-client';
import { convertItems, readPageNumber, readSearchText, toItemPage } from '#lib/server/pagination';
import type {
	AdminActivityEntry,
	AdminAlbum,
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
// Matches the API limit on owners filtered at once.
const MAX_OWNER_FILTER_COUNT = 50;

type AdminListQuery = {
	search: string;
	pageNumber: number;
};

type AdminSongQuery = AdminListQuery & {
	ownerUserIds: string[];
	genre: Genre | null;
	status: AdminPublicationStatus | null;
};

/**
 * The API client of an administration request. The area is hidden from everyone else; the API
 * still authorizes every request on its own.
 */
export function requireAdminApi(event: {
	locals: Pick<App.Locals, 'user' | 'accessToken' | 'isAdministrator'>;
	fetch: typeof fetch;
}): ApiClient {
	const { user, accessToken, isAdministrator } = event.locals;

	if (!user || !isAdministrator) {
		error(404, 'Not found');
	}

	return createApiClient({ fetch: event.fetch, accessToken });
}

export function readAdminListQuery(url: URL): AdminListQuery {
	return { search: readSearchText(url), pageNumber: readPageNumber(url) };
}

export function readAdminSongQuery(url: URL): AdminSongQuery {
	const ownerUserIds = [...new Set(url.searchParams.getAll('owner'))];
	const genre = url.searchParams.get('genre');
	const status = url.searchParams.get('status');

	if (ownerUserIds.length > MAX_OWNER_FILTER_COUNT || !ownerUserIds.every(isApiUserId)) {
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

export async function loadAdminSongs(
	api: ApiClient,
	query: AdminSongQuery
): Promise<ItemPage<AdminSong>> {
	const { ownerUserIds, genre, status } = query;
	const response = unwrapApiResponse(
		await api.GET('/admin/tracks', {
			params: {
				query: {
					...listQuery(query),
					...(ownerUserIds.length ? { ownerUserId: ownerUserIds } : {}),
					...(genre ? { genre } : {}),
					...(status ? { status: toApiPublicationStatus(status) } : {})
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

export async function loadAdminPlaylists(
	api: ApiClient,
	query: AdminListQuery
): Promise<ItemPage<AdminPlaylist>> {
	const response = unwrapApiResponse(
		await api.GET('/admin/playlists', { params: { query: listQuery(query) }, cache: 'no-store' })
	);

	return transformApiData(
		() => toItemPage(response, toAdminPlaylist),
		'Musify returned invalid administration playlists.'
	);
}

export async function loadAdminAlbums(
	api: ApiClient,
	query: AdminListQuery
): Promise<ItemPage<AdminAlbum>> {
	const response = unwrapApiResponse(
		await api.GET('/admin/albums', { params: { query: listQuery(query) }, cache: 'no-store' })
	);

	return transformApiData(
		() => toItemPage(response, toAdminAlbum),
		'Musify returned invalid administration albums.'
	);
}

export async function loadAdminUsers(
	api: ApiClient,
	query: AdminListQuery
): Promise<ItemPage<AdminUser>> {
	const response = unwrapApiResponse(
		await api.GET('/admin/users', { params: { query: listQuery(query) }, cache: 'no-store' })
	);

	return transformApiData(
		() => toItemPage(response, toAdminUser),
		'Musify returned invalid administration users.'
	);
}

export async function loadAdminActivity(
	api: ApiClient,
	query: AdminListQuery
): Promise<ItemPage<AdminActivityEntry>> {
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
	api: ApiClient,
	collection: { kind: AdminCollectionKind; id: string }
): Promise<AdminCollectionSong[]> {
	const id = readUuid(collection.id, 'Invalid collection id.');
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
	api: ApiClient,
	userId: string
): Promise<AdminUserOption> {
	const id = readApiUserId(userId);
	const user = unwrapApiResponse(
		await api.GET('/users/{id}', { params: { path: { id } }, cache: 'no-store' })
	);

	if (user?.id !== id || typeof user.name !== 'string' || !user.name.trim()) {
		error(502, 'Musify returned an invalid song owner.');
	}

	return { id: user.id, name: user.name };
}
