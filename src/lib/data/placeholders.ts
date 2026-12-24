/**
 * Stand-ins for data that has not arrived. Components draw them with their own markup and hide
 * their content under `.musify-skeleton`, so a loading view has the layout of the loaded one.
 * The texts only set the length of each shape.
 */
import type { AlbumSummary } from '#lib/data/albums';
import type { Playlist } from '#lib/data/playlists';
import type { SearchUser } from '#lib/data/search';
import type {
	AdminActivityEntry,
	AdminAlbum,
	AdminPlaylist,
	AdminSong,
	AdminStorage,
	AdminUser
} from '#lib/types/admin';
import type { ManagedTrack, MusicCollection } from '#lib/types/music';
import type { ItemPage } from '#lib/types/pagination';

const PLACEHOLDER_PREFIX = 'skeleton-';
const TITLES = [
	'Placeholder song',
	'A longer placeholder title',
	'Short title',
	'Another one here'
];
const NAMES = ['Artist name', 'Some artist', 'A longer artist name', 'Artist'];
const PLACEHOLDER_DATE = '2000-01-01T00:00:00.000Z';

export function isPlaceholder(id: string): boolean {
	return id.startsWith(PLACEHOLDER_PREFIX);
}

function createList<Item>(
	count: number,
	create: (id: string, title: string, name: string) => Item
): Item[] {
	return Array.from({ length: count }, (_, index) =>
		create(
			`${PLACEHOLDER_PREFIX}${index}`,
			TITLES[index % TITLES.length],
			NAMES[index % NAMES.length]
		)
	);
}

export function createPlaceholderPage<Item>(items: Item[]): ItemPage<Item> {
	return { items, pageNumber: 1, pageSize: items.length, totalItemCount: items.length };
}

export const PLACEHOLDER_TRACKS: ManagedTrack[] = createList(8, (id, title, name) => ({
	id,
	title,
	artist: name,
	durationSeconds: 200,
	ownerUserId: id,
	audioStatus: 'Completed',
	genres: ['Pop'],
	isExplicit: false,
	coauthors: [],
	createdAt: PLACEHOLDER_DATE
}));

export const PLACEHOLDER_PLAYLISTS: Playlist[] = createList(6, (id, title, name) => ({
	id,
	name: title,
	ownerName: name,
	description: 'A short description of the playlist',
	visibility: 'Private',
	updatedAt: PLACEHOLDER_DATE,
	role: 'Owner',
	trackCount: 12
}));

export const PLACEHOLDER_ALBUMS: AlbumSummary[] = createList(6, (id, title, name) => ({
	id,
	title,
	ownerUserId: id,
	artist: name,
	trackCount: 12
}));

export const PLACEHOLDER_COLLECTIONS: MusicCollection[] = createList(6, (id, title, name) => ({
	id,
	title,
	subtitle: name,
	trackCount: 12
}));

export const PLACEHOLDER_USERS: SearchUser[] = createList(4, (id, _title, name) => ({
	id,
	name,
	followersCount: 12
}));

export const PLACEHOLDER_ADMIN_SONGS: AdminSong[] = createList(8, (id, title, name) => ({
	id,
	title,
	owner: name,
	ownerUserId: id,
	contributors: [],
	coAuthors: [],
	genres: ['Pop'],
	status: 'published',
	isExplicit: false,
	createdAt: PLACEHOLDER_DATE,
	durationSeconds: 200
}));

export const PLACEHOLDER_ADMIN_PLAYLISTS: AdminPlaylist[] = createList(8, (id, title, name) => ({
	id,
	name: title,
	owner: name,
	ownerUserId: id,
	description: 'A short description',
	songCount: 12,
	visibility: 'public',
	isFeatured: false,
	coAuthors: []
}));

export const PLACEHOLDER_ADMIN_ALBUMS: AdminAlbum[] = createList(8, (id, title, name) => ({
	id,
	title,
	owner: name,
	ownerUserId: id,
	contributors: [],
	description: '',
	releaseYear: null,
	songCount: 12,
	status: 'published'
}));

export const PLACEHOLDER_ADMIN_USERS: AdminUser[] = createList(8, (id, _title, name) => ({
	id,
	name,
	account: 'account@example.com',
	role: 'listener'
}));

export const PLACEHOLDER_ACTIVITY: AdminActivityEntry[] = createList(8, (id, title, name) => ({
	id,
	change: 'Updated details',
	resourceKind: 'song',
	resourceName: title,
	actor: name,
	reason: 'The reason of the change',
	occurredAtUtc: PLACEHOLDER_DATE
}));

export const PLACEHOLDER_STORAGE: AdminStorage = {
	capacityBytes: 100_000_000_000,
	categories: [
		{ id: 'audio', label: 'Audio files', compactLabel: 'Audio', bytes: 0, fileCount: 100 },
		{ id: 'images', label: 'Cover images', compactLabel: 'Images', bytes: 0, fileCount: 100 },
		{ id: 'metadata', label: 'Metadata', compactLabel: 'Metadata', bytes: 0, fileCount: null }
	]
};

export const PLACEHOLDER_PROFILE = {
	user: {
		id: `${PLACEHOLDER_PREFIX}profile`,
		name: 'Profile name',
		followersCount: 100,
		followingCount: 100,
		isFollowing: false
	},
	playlists: PLACEHOLDER_PLAYLISTS,
	tracks: PLACEHOLDER_TRACKS.slice(0, 4),
	albums: PLACEHOLDER_ALBUMS
};
