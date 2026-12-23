import type { components } from '#lib/api/schema';
import { coverPath, type CoverKind } from '#lib/data/artwork';
import {
	createGuard,
	isBoolean,
	isListOf,
	isNonnegativeNumber,
	isNullable,
	isOneOf,
	isString,
	isText,
	requireValid,
	toNumber
} from '#lib/data/guards';
import { toCatalogTrack } from '#lib/data/tracks';
import type { Genre } from '#lib/data/upload';
import type { CatalogTrack } from '#lib/types/music';
import type {
	AdminActivityEntry,
	AdminAlbum,
	AdminCoAuthor,
	AdminCollectionSong,
	AdminPlaylist,
	AdminPlaylistVisibility,
	AdminPublicationStatus,
	AdminResourceKind,
	AdminSong,
	AdminStorage,
	AdminStorageCategoryId,
	AdminUser,
	AdminUserRole
} from '#lib/types/admin';

const BYTES_PER_KILOBYTE = 1000;
const STORAGE_UNITS = ['B', 'KB', 'MB', 'GB', 'TB'] as const;
const PERCENT_SCALE = 100;
const ACTIVITY_DATE_LOCALE = 'en-US';
const ACTIVITY_DAY_FORMATTER = new Intl.DateTimeFormat(ACTIVITY_DATE_LOCALE, {
	timeZone: 'UTC',
	month: 'short',
	day: 'numeric',
	year: 'numeric'
});
const ACTIVITY_TIME_FORMATTER = new Intl.DateTimeFormat(ACTIVITY_DATE_LOCALE, {
	timeZone: 'UTC',
	hour: '2-digit',
	minute: '2-digit',
	hour12: false
});

/** The administration contracts have no cover field. */
export const ADMIN_COVER_UNAVAILABLE_REASON = 'Administrators cannot change covers yet.';

type AdminSongFilters = {
	query: string;
	/** Owner names; an empty list keeps every owner. */
	owners: readonly string[];
	/** `null` keeps every genre. */
	genre: Genre | null;
	/** `null` keeps every status. */
	status: AdminPublicationStatus | null;
};

type StorageSegment = {
	id: AdminStorageCategoryId;
	label: string;
	compactLabel: string;
	sizeLabel: string;
	detail: string;
	percentOfCapacity: number;
};

export type StorageSummary = {
	usedLabel: string;
	capacityLabel: string;
	freeLabel: string;
	segments: StorageSegment[];
};

function matchesQuery(query: string, values: readonly string[]): boolean {
	const normalizedQuery = query.trim().toLowerCase();
	if (!normalizedQuery) {
		return true;
	}

	return values.some((value) => value.toLowerCase().includes(normalizedQuery));
}

export function filterAdminSongs(
	songs: readonly AdminSong[],
	filters: AdminSongFilters
): AdminSong[] {
	return songs.filter(
		(song) =>
			(!filters.owners.length || filters.owners.includes(song.owner)) &&
			(filters.genre === null || song.genres.includes(filters.genre)) &&
			(filters.status === null || song.status === filters.status) &&
			matchesQuery(filters.query, [song.title, song.owner, ...song.genres, ...song.contributors])
	);
}

export function filterAdminPlaylists(
	playlists: readonly AdminPlaylist[],
	query: string
): AdminPlaylist[] {
	return playlists.filter((playlist) => matchesQuery(query, [playlist.name, playlist.owner]));
}

export function filterAdminAlbums(albums: readonly AdminAlbum[], query: string): AdminAlbum[] {
	return albums.filter((album) =>
		matchesQuery(query, [album.title, album.owner, ...album.contributors])
	);
}

export function filterAdminUsers(users: readonly AdminUser[], query: string): AdminUser[] {
	return users.filter((user) => matchesQuery(query, [user.name, user.account]));
}

export function filterAdminActivity(
	entries: readonly AdminActivityEntry[],
	query: string
): AdminActivityEntry[] {
	return entries.filter((entry) =>
		matchesQuery(query, [entry.change, entry.resourceName, entry.actor, entry.reason])
	);
}

export function describePublicationStatus(status: AdminPublicationStatus): string {
	switch (status) {
		case 'published':
			return 'Published';
		case 'draft':
			return 'Draft';
	}
}

export function describePlaylistVisibility(visibility: AdminPlaylistVisibility): string {
	switch (visibility) {
		case 'public':
			return 'Public';
		case 'private':
			return 'Private';
	}
}

export function describeUserRole(role: AdminUserRole): string {
	switch (role) {
		case 'listener':
			return 'Listener';
		case 'administrator':
			return 'Administrator';
	}
}

export function formatSongCount(count: number): string {
	return `${count} ${count === 1 ? 'song' : 'songs'}`;
}

export function formatStorageSize(bytes: number): string {
	let unitIndex = 0;
	let size = Math.max(bytes, 0);
	while (size >= BYTES_PER_KILOBYTE && unitIndex < STORAGE_UNITS.length - 1) {
		size /= BYTES_PER_KILOBYTE;
		unitIndex += 1;
	}

	const fractionDigits = unitIndex === 0 || size >= 100 ? 0 : 1;

	return `${size.toFixed(fractionDigits)} ${STORAGE_UNITS[unitIndex]}`;
}

export function summarizeStorage(storage: AdminStorage): StorageSummary {
	const usedBytes = storage.categories.reduce((total, category) => total + category.bytes, 0);
	const freeBytes = Math.max(storage.capacityBytes - usedBytes, 0);

	return {
		usedLabel: formatStorageSize(usedBytes),
		capacityLabel: formatStorageSize(storage.capacityBytes),
		freeLabel: formatStorageSize(freeBytes),
		segments: storage.categories.map((category) => ({
			id: category.id,
			label: category.label,
			compactLabel: category.compactLabel,
			sizeLabel: formatStorageSize(category.bytes),
			detail:
				category.fileCount === null
					? ''
					: `${category.fileCount.toLocaleString('en-US')} ${category.fileCount === 1 ? 'file' : 'files'}`,
			percentOfCapacity:
				storage.capacityBytes > 0
					? Math.min((category.bytes / storage.capacityBytes) * PERCENT_SCALE, PERCENT_SCALE)
					: 0
		}))
	};
}

export function formatActivityDate(occurredAtUtc: string): string {
	const date = new Date(occurredAtUtc);
	if (Number.isNaN(date.getTime())) {
		return '';
	}

	return `${ACTIVITY_DAY_FORMATTER.format(date)}, ${ACTIVITY_TIME_FORMATTER.format(date)}`;
}

/** Catalog songs that are not yet part of a playlist or album, shaped as collection entries. */
export function listAddableCollectionSongs(
	candidates: readonly AdminCollectionSong[],
	current: readonly AdminCollectionSong[]
): AdminCollectionSong[] {
	const currentIds = new Set(current.map((song) => song.id));

	return candidates.filter((song) => !currentIds.has(song.id));
}

export function toAdminCollectionCandidate(song: AdminSong): AdminCollectionSong {
	return {
		id: song.id,
		title: song.title,
		artist: song.owner,
		durationSeconds: song.durationSeconds
	};
}

const isCoAuthorList = isListOf(createGuard<AdminCoAuthor>({ userId: isString, name: isString }));

export const isPublicationStatus = isOneOf<AdminPublicationStatus>(['published', 'draft']);

export const isAdminSong = createGuard<AdminSong>({
	id: isString,
	title: isString,
	owner: isString,
	ownerUserId: isString,
	contributors: isListOf(isString),
	coAuthors: isCoAuthorList,
	genres: isListOf(isString),
	status: isPublicationStatus,
	isExplicit: isBoolean,
	createdAt: isString,
	durationSeconds: isNonnegativeNumber
});

export const isAdminCollectionSong = createGuard<AdminCollectionSong>({
	id: isText,
	title: isString,
	artist: isString,
	durationSeconds: isNonnegativeNumber
});

export const isAdminPlaylist = createGuard<AdminPlaylist>({
	id: isString,
	name: isString,
	owner: isString,
	ownerUserId: isString,
	description: isString,
	songCount: isNonnegativeNumber,
	visibility: isOneOf(['public', 'private']),
	coAuthors: isCoAuthorList
});

export const isAdminAlbum = createGuard<AdminAlbum>({
	id: isString,
	title: isString,
	owner: isString,
	ownerUserId: isString,
	contributors: isListOf(isString),
	description: isString,
	releaseYear: isNullable(isNonnegativeNumber),
	songCount: isNonnegativeNumber,
	status: isPublicationStatus
});

export const isAdminUser = createGuard<AdminUser>({
	id: isString,
	name: isString,
	account: isString,
	role: isOneOf(['listener', 'administrator'])
});

export const isAdminActivityEntry = createGuard<AdminActivityEntry>({
	id: isString,
	change: isString,
	resourceKind: isOneOf(['song', 'playlist', 'album']),
	resourceName: isString,
	actor: isString,
	reason: isString,
	occurredAtUtc: isString
});

type AdminTrackResponse = components['schemas']['AdminTrackResponse'];
type AdminPlayListResponse = components['schemas']['AdminPlayListResponse'];
type AdminAlbumResponse = components['schemas']['AdminAlbumResponse'];
type AdminCollectionTrackResponse = components['schemas']['AdminCollectionTrackResponse'];
type AdminUserResponse = components['schemas']['AdminUserResponse'];
type AdminActivityResponse = components['schemas']['AdminActivityResponse'];
type AdminChange = components['schemas']['AdminChange'];
type AdminResourceKindResponse = components['schemas']['AdminResourceKind'];
type StorageUsageResponse = components['schemas']['StorageUsageResponse'];

function toCount(value: number | string): number {
	const count = toNumber(value);

	if (!isNonnegativeNumber(count)) {
		throw new Error(`Invalid count: ${String(value)}.`);
	}

	return count;
}

// Measurements taken before files were counted have no count.
function toFileCount(value: number | string | null | undefined): number | null {
	return value === null || value === undefined ? null : toCount(value);
}

// A song is only playable once its audio is processed and it is not being removed.
function toPublicationStatus(track: AdminTrackResponse): AdminPublicationStatus {
	return track.audioStatus === 'Completed' && track.lifeCycleStatus === 'Active'
		? 'published'
		: 'draft';
}

function toPlaylistVisibility(
	visibility: AdminPlayListResponse['visibility']
): AdminPlaylistVisibility {
	switch (visibility) {
		case 'Public':
			return 'public';
		case 'Private':
			return 'private';
	}
}

function toUserRole(role: AdminUserResponse['role']): AdminUserRole {
	switch (role) {
		case 'Administrator':
			return 'administrator';
		case 'Listener':
		case 'Unknown':
			return 'listener';
	}
}

function toResourceKind(kind: AdminResourceKindResponse): AdminResourceKind | null {
	switch (kind) {
		case 'Track':
			return 'song';
		case 'PlayList':
			return 'playlist';
		case 'Album':
			return 'album';
		case 'Unknown':
			return null;
	}
}

function describeResourceKind(kind: AdminResourceKind): string {
	switch (kind) {
		case 'song':
			return 'Song';
		case 'playlist':
			return 'Playlist';
		case 'album':
			return 'Album';
	}
}

function describeChange(change: AdminChange): string {
	switch (change) {
		case 'Updated':
			return 'updated';
		case 'Deleted':
			return 'deleted';
		case 'OwnerTransferred':
			return 'owner transferred';
		case 'CoAuthorRemoved':
			return 'co-author removed';
		case 'Unknown':
			return 'changed';
	}
}

function toAdminCoAuthor(coAuthor: { userId: string; name: string }): AdminCoAuthor {
	return { userId: coAuthor.userId, name: coAuthor.name };
}

export function toAdminSong(track: AdminTrackResponse): AdminSong {
	return requireValid(
		isAdminSong,
		{
			id: track.id,
			title: track.title,
			owner: track.ownerName,
			ownerUserId: track.ownerUserId,
			contributors: [track.ownerName, ...track.coAuthors.map((coAuthor) => coAuthor.name)],
			coAuthors: track.coAuthors.map(toAdminCoAuthor),
			genres: [...track.tags],
			status: toPublicationStatus(track),
			// The API has no explicit-content flag yet.
			isExplicit: false,
			createdAt: track.createdAt,
			durationSeconds: toCount(track.duration)
		},
		'song'
	);
}

export function toAdminCollectionSong(track: AdminCollectionTrackResponse): AdminCollectionSong {
	return requireValid(
		isAdminCollectionSong,
		{
			id: track.id,
			title: track.title,
			artist: track.ownerName,
			durationSeconds: toCount(track.duration)
		},
		'collection song'
	);
}

export function toAdminPlaylist(playlist: AdminPlayListResponse): AdminPlaylist {
	return requireValid(
		isAdminPlaylist,
		{
			id: playlist.id,
			name: playlist.name,
			owner: playlist.ownerName,
			ownerUserId: playlist.ownerUserId,
			description: playlist.description ?? '',
			songCount: toCount(playlist.trackCount),
			visibility: toPlaylistVisibility(playlist.visibility),
			coAuthors: playlist.coAuthors.map(toAdminCoAuthor)
		},
		'playlist'
	);
}

export function toAdminAlbum(album: AdminAlbumResponse): AdminAlbum {
	return requireValid(
		isAdminAlbum,
		{
			id: album.id,
			title: album.title,
			owner: album.ownerName,
			ownerUserId: album.ownerUserId,
			contributors: [album.ownerName],
			description: album.description ?? '',
			releaseYear: album.releaseYear === null ? null : toCount(album.releaseYear),
			songCount: toCount(album.trackCount),
			status: album.lifeCycleStatus === 'Active' ? 'published' : 'draft'
		},
		'album'
	);
}

export function toAdminUser(user: AdminUserResponse): AdminUser {
	return requireValid(
		isAdminUser,
		{
			id: user.id,
			name: user.name,
			// Users have no public handle; the account column shows the Zitadel user id.
			account: user.id,
			role: toUserRole(user.role)
		},
		'user'
	);
}

export function toAdminActivityEntry(entry: AdminActivityResponse): AdminActivityEntry | null {
	const resourceKind = toResourceKind(entry.resourceKind);
	if (!resourceKind) {
		return null;
	}

	return requireValid(
		isAdminActivityEntry,
		{
			id: entry.id,
			change: `${describeResourceKind(resourceKind)} ${describeChange(entry.change)}`,
			resourceKind,
			resourceName: entry.resourceName,
			actor: entry.actorName,
			reason: entry.reason,
			occurredAtUtc: entry.occurredAt
		},
		'activity entry'
	);
}

export function toAdminStorage(usage: StorageUsageResponse): AdminStorage {
	return {
		capacityBytes: toCount(usage.capacityBytes),
		categories: [
			{
				id: 'audio',
				label: 'Audio files',
				compactLabel: 'Audio',
				bytes: toCount(usage.audioBytes),
				fileCount: toFileCount(usage.audioFileCount)
			},
			{
				id: 'images',
				label: 'Images & covers',
				compactLabel: 'Images',
				bytes: toCount(usage.imageBytes),
				fileCount: toFileCount(usage.imageFileCount)
			},
			{
				id: 'metadata',
				label: 'Lyrics & metadata',
				compactLabel: 'Lyrics',
				bytes: toCount(usage.metadataBytes),
				fileCount: toFileCount(usage.metadataFileCount)
			}
		]
	};
}

// The API streams only active, processed songs, which is what "published" means here.
export function isAdminSongPlayable(song: AdminSong): boolean {
	return song.status === 'published';
}

export function toAdminPlaybackTrack(song: AdminSong): CatalogTrack {
	return toCatalogTrack({
		id: song.id,
		title: song.title,
		artist: song.owner,
		duration: song.durationSeconds
	});
}

/** The API route segment of each administered resource, shared by the BFF routes and their cover. */
export const ADMIN_RESOURCE_ROUTE_SEGMENTS = {
	song: 'tracks',
	playlist: 'playlists',
	album: 'albums'
} as const satisfies Record<AdminResourceKind, CoverKind>;

const ADMIN_RESOURCE_KINDS = [
	'song',
	'playlist',
	'album'
] as const satisfies readonly AdminResourceKind[];

/** The resource kind a route segment names, or null when it is not an administered resource. */
export function readAdminResourceKind(segment: string): AdminResourceKind | null {
	return (
		ADMIN_RESOURCE_KINDS.find((kind) => ADMIN_RESOURCE_ROUTE_SEGMENTS[kind] === segment) ?? null
	);
}

/** The cover of a listed item; illustrative ids never reach the API, so the preview keeps placeholders. */
export function describeAdminCover(options: {
	kind: AdminResourceKind;
	id: string;
	isIllustrative: boolean;
}): string | undefined {
	return options.isIllustrative ? undefined : toAdminCoverSrc(options.kind, options.id);
}

/** The app's artwork route for a song, playlist or album shown in an administration list. */
export function toAdminCoverSrc(kind: AdminResourceKind, id: string): string {
	return coverPath({ kind: ADMIN_RESOURCE_ROUTE_SEGMENTS[kind], id, size: 'small' });
}
