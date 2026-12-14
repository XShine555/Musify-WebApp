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
import { GENRES, isGenre, type Genre, type GenreOption } from '#lib/data/upload';
import { createAdminLayoutFixture } from '#lib/server/admin-layout-fixture';
import { unwrapApiResponse, type createTypedApiClient } from '#lib/server/api-client';
import { isDemoMode } from '#lib/server/config';
import { readPageNumber, readSearchText, sliceItemPage, toItemPage } from '#lib/server/pagination';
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
	AdminResourceKind,
	AdminSong,
	AdminUser,
	AdminUserOption
} from '#lib/types/admin';
import type { ItemPage } from '#lib/types/pagination';

type ApiClient = ReturnType<typeof createTypedApiClient>;

const LIST_PAGE_SIZE = 25;
const USER_ID_PATTERN = /^[A-Za-z0-9-]{1,64}$/;
// Matches the API limit on owners filtered at once.
const MAX_OWNER_FILTER_COUNT = 50;
const API_USER_ID_PATTERN = /^[1-9]\d{0,18}$/;
const MAX_API_USER_ID = 9223372036854775807n;
const COLLECTION_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type AdminAccess = {
	user: unknown;
	isAdministrator: boolean;
};

export type AdminSource =
	{ kind: 'preview'; catalog: AdminCatalog } | { kind: 'api'; api: ApiClient };

export type AdminListQuery = {
	search: string;
	pageNumber: number;
};

export type AdminSongQuery = AdminListQuery & {
	ownerUserIds: string[];
	genre: Genre | null;
	status: AdminPublicationStatus | null;
};

// The development demo without a session keeps the illustrative fixture.
export function isAdminPreviewAvailable(locals: { user: unknown }): boolean {
	return isDemoMode() && !locals.user;
}

export function resolveAdminSource(access: AdminAccess, createApi: () => ApiClient): AdminSource {
	if (isAdminPreviewAvailable(access)) {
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

	// Illustrative users have text ids; the API path requires a numeric one.
	if (
		ownerUserIds.length > MAX_OWNER_FILTER_COUNT ||
		!ownerUserIds.every((ownerUserId) => USER_ID_PATTERN.test(ownerUserId))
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

function readApiUserId(value: string): string {
	if (!API_USER_ID_PATTERN.test(value) || BigInt(value) > MAX_API_USER_ID) {
		error(400, 'Invalid user id.');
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

function transformApiData<Result>(transform: () => Result, message: string): Result {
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
			activity: overview.recentActivity
				.map(toAdminActivityEntry)
				.filter((entry): entry is AdminActivityEntry => entry !== null),
			storage: toAdminStorage(storage)
		}),
		'Musify returned an invalid administration overview.'
	);
}

export async function loadAdminSongPage(
	api: ApiClient,
	query: AdminSongQuery
): Promise<ItemPage<AdminSong>> {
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

export function pageAdminSongFixture(
	catalog: AdminCatalog,
	query: AdminSongQuery
): ItemPage<AdminSong> {
	const owners = catalog.users
		.filter((user) => query.ownerUserIds.includes(user.id))
		.map((user) => user.name);
	const songs = filterAdminSongs(catalog.songs, {
		query: query.search,
		owners,
		genre: query.genre ?? '',
		status: query.status ?? ''
	});

	return sliceFixturePage(songs, query);
}

export async function loadAdminPlaylistPage(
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

export function pageAdminPlaylistFixture(
	catalog: AdminCatalog,
	query: AdminListQuery
): ItemPage<AdminPlaylist> {
	return sliceFixturePage(filterAdminPlaylists(catalog.playlists, query.search), query);
}

export async function loadAdminAlbumPage(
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

export function pageAdminAlbumFixture(
	catalog: AdminCatalog,
	query: AdminListQuery
): ItemPage<AdminAlbum> {
	return sliceFixturePage(filterAdminAlbums(catalog.albums, query.search), query);
}

export function readAdminCollectionId(value: string): string {
	if (!COLLECTION_ID_PATTERN.test(value)) {
		error(400, 'Invalid collection id.');
	}

	return value;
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

	const id = readAdminCollectionId(collection.id);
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
		() => response.tracks.map(toAdminCollectionSong),
		'Musify returned invalid collection songs.'
	);
}

export async function loadAdminUserPage(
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

export function pageAdminUserFixture(
	catalog: AdminCatalog,
	query: AdminListQuery
): ItemPage<AdminUser> {
	return sliceFixturePage(filterAdminUsers(catalog.users, query.search), query);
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

export async function loadAdminActivityPage(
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

export function pageAdminActivityFixture(
	catalog: AdminCatalog,
	query: AdminListQuery
): ItemPage<AdminActivityEntry> {
	return sliceFixturePage(filterAdminActivity(catalog.activity, query.search), query);
}

/** One page of each administration list, from the demo fixture or the API. */
export async function loadAdminSongs(
	source: AdminSource,
	query: AdminSongQuery
): Promise<ItemPage<AdminSong>> {
	return source.kind === 'preview'
		? pageAdminSongFixture(source.catalog, query)
		: loadAdminSongPage(source.api, query);
}

export async function loadAdminPlaylists(
	source: AdminSource,
	query: AdminListQuery
): Promise<ItemPage<AdminPlaylist>> {
	return source.kind === 'preview'
		? pageAdminPlaylistFixture(source.catalog, query)
		: loadAdminPlaylistPage(source.api, query);
}

export async function loadAdminAlbums(
	source: AdminSource,
	query: AdminListQuery
): Promise<ItemPage<AdminAlbum>> {
	return source.kind === 'preview'
		? pageAdminAlbumFixture(source.catalog, query)
		: loadAdminAlbumPage(source.api, query);
}

export async function loadAdminUsers(
	source: AdminSource,
	query: AdminListQuery
): Promise<ItemPage<AdminUser>> {
	return source.kind === 'preview'
		? pageAdminUserFixture(source.catalog, query)
		: loadAdminUserPage(source.api, query);
}

export async function loadAdminActivity(
	source: AdminSource,
	query: AdminListQuery
): Promise<ItemPage<AdminActivityEntry>> {
	return source.kind === 'preview'
		? pageAdminActivityFixture(source.catalog, query)
		: loadAdminActivityPage(source.api, query);
}

// Matches the API limit on the reason recorded in the activity log.
const ADMIN_REASON_MAX_LENGTH = 500;

export type AdminResource = { kind: AdminResourceKind; id: string };

function readRouteResourceKind(value: string): AdminResourceKind {
	switch (value) {
		case 'tracks':
			return 'song';
		case 'playlists':
			return 'playlist';
		case 'albums':
			return 'album';
		default:
			error(404, 'Not found');
	}
}

/** The resource an administration API route names, as `/api/admin/{kind}/{id}`. */
export function readAdminResource(params: { kind: string; id: string }): AdminResource {
	return { kind: readRouteResourceKind(params.kind), id: readAdminCollectionId(params.id) };
}

function requireApiClient(source: AdminSource): ApiClient {
	if (source.kind === 'preview') {
		error(403, 'Illustrative changes cannot be saved.');
	}

	return source.api;
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readRecord(value: unknown): Record<string, unknown> {
	if (!isRecord(value)) {
		error(400, 'Invalid administration request.');
	}

	return value;
}

function readRequiredText(value: unknown, field: string): string {
	if (typeof value !== 'string' || !value.trim()) {
		error(400, `The ${field} is required.`);
	}

	return value.trim();
}

function readOptionalText(value: unknown, field: string): string | null {
	if (value === null) {
		return null;
	}

	if (typeof value !== 'string') {
		error(400, `Invalid ${field}.`);
	}

	return value.trim() || null;
}

function readReason(value: unknown): string {
	const reason = readRequiredText(value, 'reason');

	if (reason.length > ADMIN_REASON_MAX_LENGTH) {
		error(400, `The reason must have at most ${ADMIN_REASON_MAX_LENGTH} characters.`);
	}

	return reason;
}

function readTrackIds(value: unknown): string[] {
	if (!Array.isArray(value)) {
		error(400, 'Invalid track list.');
	}

	return value.map((trackId: unknown) => {
		if (typeof trackId !== 'string') {
			error(400, 'Invalid track id.');
		}

		return readAdminCollectionId(trackId);
	});
}

function readCoAuthorRemovals(value: unknown): string[] {
	if (!Array.isArray(value)) {
		error(400, 'Invalid co-author list.');
	}

	return value.map((userId: unknown) => {
		if (typeof userId !== 'string') {
			error(400, 'Invalid co-author.');
		}

		return readApiUserId(userId);
	});
}

function requireRemoved(result: { response: Response }, resource: string): void {
	const status = result.response.status;

	if (status !== 204) {
		error(
			status >= 400 && status <= 599 ? status : 502,
			`The ${resource} co-author could not be removed.`
		);
	}
}

function readGenres(value: unknown): Genre[] {
	if (!Array.isArray(value) || !value.every(isGenre)) {
		error(400, 'Invalid song genres.');
	}

	return value;
}

function readReleaseYear(value: unknown): number | null {
	if (value === null) {
		return null;
	}

	if (typeof value !== 'number' || !Number.isInteger(value)) {
		error(400, 'Invalid release year.');
	}

	return value;
}

function toApiPlaylistVisibility(value: unknown) {
	switch (value) {
		case 'public':
			return 'Public' as const;
		case 'private':
			return 'Private' as const;
		default:
			error(400, 'Invalid playlist visibility.');
	}
}

/** The genres a song editor offers, with the pairs the API rejects together. */
export async function loadAdminGenreOptions(source: AdminSource): Promise<GenreOption[]> {
	// The illustrative catalog has no API, so every genre is offered without conflicts.
	if (source.kind === 'preview') {
		return GENRES.map((genre) => ({ genre, incompatibleWith: [] }));
	}

	return loadUploadGenres(source.api);
}

export async function changeAdminSong(
	source: AdminSource,
	trackId: string,
	value: unknown
): Promise<AdminSong> {
	const api = requireApiClient(source);
	const body = readRecord(value);

	if (typeof body.ownerUserId !== 'string') {
		error(400, 'Invalid song author.');
	}

	const change = {
		ownerUserId: readApiUserId(body.ownerUserId),
		title: readRequiredText(body.title, 'title'),
		tags: readGenres(body.genres),
		reason: readReason(body.reason)
	};
	const removedCoAuthors = readCoAuthorRemovals(body.removedCoAuthorUserIds);

	// Co-authors go first, so the saved song comes back without them.
	for (const userId of removedCoAuthors) {
		requireRemoved(
			await api.POST('/admin/tracks/{trackId}/co-authors/{userId}/removal', {
				params: { path: { trackId, userId } },
				body: { reason: change.reason },
				cache: 'no-store'
			}),
			'song'
		);
	}

	const response = unwrapApiResponse(
		await api.PUT('/admin/tracks/{trackId}', {
			params: { path: { trackId } },
			body: change,
			cache: 'no-store'
		})
	);

	return transformApiData(() => toAdminSong(response), 'Musify returned an invalid song.');
}

export async function changeAdminPlaylist(
	source: AdminSource,
	playlistId: string,
	value: unknown
): Promise<AdminPlaylist> {
	const api = requireApiClient(source);
	const body = readRecord(value);

	if (typeof body.ownerUserId !== 'string') {
		error(400, 'Invalid playlist owner.');
	}

	const change = {
		ownerUserId: readApiUserId(body.ownerUserId),
		name: readRequiredText(body.name, 'playlist name'),
		description: readOptionalText(body.description, 'description'),
		visibility: toApiPlaylistVisibility(body.visibility),
		trackIds: readTrackIds(body.trackIds),
		reason: readReason(body.reason)
	};
	const removedCoAuthors = readCoAuthorRemovals(body.removedCoAuthorUserIds);

	// Co-authors go first, so the saved playlist comes back without them.
	for (const userId of removedCoAuthors) {
		requireRemoved(
			await api.POST('/admin/playlists/{playlistId}/co-authors/{userId}/removal', {
				params: { path: { playlistId, userId } },
				body: { reason: change.reason },
				cache: 'no-store'
			}),
			'playlist'
		);
	}

	const response = unwrapApiResponse(
		await api.PUT('/admin/playlists/{playlistId}', {
			params: { path: { playlistId } },
			body: change,
			cache: 'no-store'
		})
	);

	return transformApiData(() => toAdminPlaylist(response), 'Musify returned an invalid playlist.');
}

export async function changeAdminAlbum(
	source: AdminSource,
	albumId: string,
	value: unknown
): Promise<AdminAlbum> {
	const api = requireApiClient(source);
	const body = readRecord(value);

	if (typeof body.ownerUserId !== 'string') {
		error(400, 'Invalid album author.');
	}

	const change = {
		ownerUserId: readApiUserId(body.ownerUserId),
		title: readRequiredText(body.title, 'title'),
		description: readOptionalText(body.description, 'description'),
		releaseYear: readReleaseYear(body.releaseYear),
		trackIds: readTrackIds(body.trackIds),
		reason: readReason(body.reason)
	};

	const response = unwrapApiResponse(
		await api.PUT('/admin/albums/{albumId}', {
			params: { path: { albumId } },
			body: change,
			cache: 'no-store'
		})
	);

	return transformApiData(() => toAdminAlbum(response), 'Musify returned an invalid album.');
}

export async function deleteAdminResource(
	source: AdminSource,
	resource: AdminResource,
	value: unknown
): Promise<void> {
	const api = requireApiClient(source);
	const body = { reason: readReason(readRecord(value).reason) };
	let result;

	switch (resource.kind) {
		case 'song':
			result = await api.POST('/admin/tracks/{trackId}/deletion', {
				params: { path: { trackId: resource.id } },
				body,
				cache: 'no-store'
			});
			break;
		case 'playlist':
			result = await api.POST('/admin/playlists/{playlistId}/deletion', {
				params: { path: { playlistId: resource.id } },
				body,
				cache: 'no-store'
			});
			break;
		case 'album':
			result = await api.POST('/admin/albums/{albumId}/deletion', {
				params: { path: { albumId: resource.id } },
				body,
				cache: 'no-store'
			});
			break;
	}

	const status = result.response.status;

	if (status !== 204) {
		error(
			status >= 400 && status <= 599 ? status : 502,
			`The ${resource.kind} could not be deleted.`
		);
	}
}
