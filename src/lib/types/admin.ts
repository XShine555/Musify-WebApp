export type AdminPublicationStatus = 'published' | 'draft';

export type AdminPlaylistVisibility = 'public' | 'private';

export type AdminUserRole = 'listener' | 'administrator';

export type AdminResourceKind = 'song' | 'playlist' | 'album';

export type AdminSong = {
	id: string;
	title: string;
	owner: string;
	contributors: string[];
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
	description: string;
	songCount: number;
	songs: AdminCollectionSong[];
	visibility: AdminPlaylistVisibility;
};

export type AdminAlbum = {
	id: string;
	title: string;
	owner: string;
	contributors: string[];
	description: string;
	songCount: number;
	songs: AdminCollectionSong[];
	status: AdminPublicationStatus;
};

export type AdminUser = {
	id: string;
	name: string;
	account: string;
	role: AdminUserRole;
};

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
	users: AdminUser[];
	activity: AdminActivityEntry[];
	storage: AdminStorage;
};
