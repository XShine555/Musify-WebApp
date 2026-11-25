import type {
	AdminActivityEntry,
	AdminAlbum,
	AdminCollectionSong,
	AdminPlaylist,
	AdminPlaylistVisibility,
	AdminPublicationStatus,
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

export type AdminSongFilters = {
	query: string;
	owner: string;
	status: AdminPublicationStatus | '';
};

export type StorageSegment = {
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
			(!filters.owner || song.owner === filters.owner) &&
			(!filters.status || song.status === filters.status) &&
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

export function listSongOwners(songs: readonly AdminSong[]): string[] {
	return [...new Set(songs.map((song) => song.owner))].sort((first, second) =>
		first.localeCompare(second)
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
				category.fileCount === null ? '' : `${category.fileCount.toLocaleString('en-US')} files`,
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

	const day = date.toLocaleDateString(ACTIVITY_DATE_LOCALE, {
		timeZone: 'UTC',
		month: 'short',
		day: 'numeric',
		year: 'numeric'
	});
	const time = date.toLocaleTimeString(ACTIVITY_DATE_LOCALE, {
		timeZone: 'UTC',
		hour: '2-digit',
		minute: '2-digit',
		hour12: false
	});

	return `${day}, ${time}`;
}

/** Catalog songs that are not yet part of a playlist or album, shaped as collection entries. */
export function listAddableCollectionSongs(
	catalog: readonly AdminSong[],
	current: readonly AdminCollectionSong[]
): AdminCollectionSong[] {
	const currentTitles = new Set(current.map((song) => song.title));

	return catalog
		.filter((song) => !currentTitles.has(song.title))
		.map((song) => ({
			id: `catalog-${song.id}`,
			title: song.title,
			artist: song.owner,
			durationSeconds: song.durationSeconds
		}));
}
