export type AdminPublicationStatus = 'published' | 'draft';

export type AdminPlaylistVisibility = 'public' | 'private';

export type AdminUserRole = 'listener' | 'administrator';

export type AdminResourceKind = 'song' | 'playlist' | 'album';

export type AdminCollectionKind = 'playlist' | 'album';

/** A co-author an administrator can remove from a song or playlist. */
export type AdminCoAuthor = {
	userId: string;
	name: string;
};

export type AdminSong = {
	id: string;
	title: string;
	owner: string;
	ownerUserId: string;
	contributors: string[];
	coAuthors: AdminCoAuthor[];
	genres: string[];
	status: AdminPublicationStatus;
	isExplicit: boolean;
	createdAt: string;
	durationSeconds: number;
};

export type AdminCollectionSong = {
	id: string;
	title: string;
	artist: string;
	durationSeconds: number;
};

export type AdminPlaylist = {
	id: string;
	name: string;
	owner: string;
	ownerUserId: string;
	description: string;
	songCount: number;
	visibility: AdminPlaylistVisibility;
	coAuthors: AdminCoAuthor[];
};

export type AdminAlbum = {
	id: string;
	title: string;
	owner: string;
	ownerUserId: string;
	contributors: string[];
	description: string;
	/** Not shown, but every change sends it back because the API clears a missing year. */
	releaseYear: number | null;
	songCount: number;
	status: AdminPublicationStatus;
};

export type AdminUser = {
	id: string;
	name: string;
	account: string;
	role: AdminUserRole;
};

export type AdminUserOption = Pick<AdminUser, 'id' | 'name'>;

export type AdminActivityEntry = {
	id: string;
	change: string;
	resourceKind: AdminResourceKind;
	resourceName: string;
	actor: string;
	reason: string;
	occurredAtUtc: string;
};

export type AdminStorageCategoryId = 'audio' | 'images' | 'metadata';

export type AdminStorageCategory = {
	id: AdminStorageCategoryId;
	label: string;
	compactLabel: string;
	bytes: number;
	fileCount: number | null;
};

export type AdminStorage = {
	capacityBytes: number;
	categories: AdminStorageCategory[];
};

export type AdminCatalogTotals = {
	songs: number;
	playlists: number;
	albums: number;
};

export type AdminCatalog = {
	totals: AdminCatalogTotals;
	songs: AdminSong[];
	playlists: AdminPlaylist[];
	albums: AdminAlbum[];
	/** Songs of each illustrative playlist and album, by collection id. */
	collectionSongs: Record<string, AdminCollectionSong[]>;
	users: AdminUser[];
	activity: AdminActivityEntry[];
	storage: AdminStorage;
};

export type AdminOverview = {
	totals: AdminCatalogTotals;
	activity: AdminActivityEntry[];
	storage: AdminStorage;
};

/** What clicking anywhere on an administration row does. */
export type AdminRowAction =
	/** `href` is an internal path; the row resolves it against the base path. */
	| { kind: 'link'; label: string; href: string }
	| { kind: 'button'; label: string; onActivate: () => void };
