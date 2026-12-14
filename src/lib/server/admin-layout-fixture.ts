import type {
	AdminActivityEntry,
	AdminAlbum,
	AdminCatalog,
	AdminCollectionSong,
	AdminPlaylist,
	AdminSong,
	AdminUser
} from '#lib/types/admin';
import { layoutUser } from '#lib/server/home-layout-fixture';

const SAMPLE_DURATION_SECONDS = 222;

type SongSeed = Pick<AdminSong, 'title' | 'owner' | 'genres'> & {
	coAuthors?: AdminSong['coAuthors'];
};
type PlaylistSeed = Pick<AdminPlaylist, 'name' | 'owner' | 'songCount' | 'visibility'>;
type AlbumSeed = Pick<AdminAlbum, 'title' | 'owner' | 'songCount'>;
type UserSeed = Pick<AdminUser, 'name' | 'account' | 'role'>;
type ActivitySeed = Pick<
	AdminActivityEntry,
	'change' | 'resourceKind' | 'resourceName' | 'reason' | 'occurredAtUtc'
>;

const SONG_SEEDS: readonly SongSeed[] = [
	{
		title: 'Midnight Echo',
		owner: 'Alex Rivera',
		genres: ['Electronic', 'Indie'],
		coAuthors: [{ userId: 'illustrative-admin-user-2', name: 'María Soler' }]
	},
	{ title: 'Luz de la Ciudad', owner: 'María Soler', genres: ['Pop', 'Indie'] },
	{ title: 'Neon Coast', owner: 'Liam Park', genres: ['Alternative'] },
	{ title: 'Dancing in the Rain', owner: 'Nora Vega', genres: ['Pop'] },
	{ title: 'Parallel Lines', owner: 'Iris Park', genres: ['Indie'] },
	{ title: 'Sol de medianoche', owner: 'Diego Ruiz', genres: ['Pop', 'Indie'] },
	{ title: 'Golden Hour', owner: 'Amara Johnson', genres: ['Indie'] },
	{ title: 'Nocturne', owner: 'Mika Tanaka', genres: ['Jazz'] },
	{ title: 'Paper Planes', owner: 'Alex Rivera', genres: ['Indie'] },
	{ title: 'Costa Brava', owner: 'María Soler', genres: ['Pop'] },
	{ title: 'Low Tide', owner: 'Liam Park', genres: ['Alternative'] },
	{ title: 'Velvet Sky', owner: 'Nora Vega', genres: ['Pop', 'Indie'] },
	{ title: 'Static Bloom', owner: 'Iris Park', genres: ['Electronic'] },
	{ title: 'Camino al Mar', owner: 'Diego Ruiz', genres: ['Pop'] },
	{ title: 'First Light', owner: 'Amara Johnson', genres: ['Indie'] },
	{ title: 'Blue Hour', owner: 'Mika Tanaka', genres: ['Jazz'] },
	{ title: 'Afterglow', owner: 'Alex Rivera', genres: ['Electronic', 'Indie'] },
	{ title: 'Ciudad Dormida', owner: 'María Soler', genres: ['Indie'] },
	{ title: 'Highway Lights', owner: 'Liam Park', genres: ['Alternative'] },
	{ title: 'Soft Rain', owner: 'Nora Vega', genres: ['Pop'] }
];

function createSongs(users: readonly AdminUser[]): AdminSong[] {
	return SONG_SEEDS.map(({ title, owner, genres, coAuthors = [] }, index) => ({
		id: `illustrative-admin-song-${index + 1}`,
		title,
		owner,
		ownerUserId:
			users.find((user) => user.name === owner)?.id ?? `illustrative-admin-owner-${index + 1}`,
		contributors: [owner, ...coAuthors.map(({ name }) => name)],
		coAuthors: [...coAuthors],
		genres: [...genres],
		status: 'published',
		isExplicit: index % 4 === 1,
		createdAt: new Date(Date.UTC(2026, 9, 28 - index * 3)).toISOString(),
		durationSeconds: SAMPLE_DURATION_SECONDS
	}));
}

const PLAYLIST_SEEDS: readonly PlaylistSeed[] = [
	{ name: 'Noches Indie', owner: 'María Soler', songCount: 12, visibility: 'public' },
	{ name: 'Late Night Drives', owner: 'Alex Rivera', songCount: 18, visibility: 'public' },
	{ name: 'Soft Focus', owner: 'Nora Vega', songCount: 9, visibility: 'private' }
];

const ALBUM_SEEDS: readonly AlbumSeed[] = [
	{ title: 'Midnight Echoes', owner: 'Alex Rivera', songCount: 8 },
	{ title: 'Luces de la Ciudad', owner: 'María Soler', songCount: 6 },
	{ title: 'Parallel Lines', owner: 'Iris Park', songCount: 5 }
];

const USER_SEEDS: readonly UserSeed[] = [
	{ name: 'Alex Rivera', account: 'alex-rivera', role: 'listener' },
	{ name: 'María Soler', account: 'maria-soler', role: 'listener' },
	{ name: 'Iris Park', account: 'iris-park', role: 'listener' },
	{ name: 'ZITADEL Admin', account: 'zitadel-admin', role: 'administrator' }
];

const ACTIVITY_SEEDS: readonly ActivitySeed[] = [
	{
		change: 'Metadata updated',
		resourceKind: 'song',
		resourceName: 'Midnight Echo',
		reason: 'Corrected the song title',
		occurredAtUtc: '2026-10-21T14:32:00Z'
	},
	{
		change: 'Song published',
		resourceKind: 'song',
		resourceName: 'Luz de la Ciudad',
		reason: 'Publication approved',
		occurredAtUtc: '2026-10-21T11:08:00Z'
	},
	{
		change: 'Playlist updated',
		resourceKind: 'playlist',
		resourceName: 'Noches Indie',
		reason: 'Updated its description',
		occurredAtUtc: '2026-10-20T16:45:00Z'
	}
];

function createPlaylists(users: readonly AdminUser[]): AdminPlaylist[] {
	return PLAYLIST_SEEDS.map((playlist, index) => ({
		...playlist,
		id: `illustrative-admin-playlist-${index + 1}`,
		ownerUserId:
			users.find((user) => user.name === playlist.owner)?.id ??
			`illustrative-admin-owner-${index + 1}`,
		description: '',
		coAuthors: []
	}));
}

function createAlbums(users: readonly AdminUser[]): AdminAlbum[] {
	return ALBUM_SEEDS.map((album, index) => ({
		...album,
		id: `illustrative-admin-album-${index + 1}`,
		ownerUserId:
			users.find((user) => user.name === album.owner)?.id ??
			`illustrative-admin-owner-${index + 1}`,
		contributors: [album.owner],
		description: '',
		releaseYear: null,
		status: 'published'
	}));
}

function createCollectionSongs(
	collections: readonly { id: string; songCount: number; artist: string | null }[]
): Record<string, AdminCollectionSong[]> {
	return Object.fromEntries(
		collections.map((collection, index) => [
			collection.id,
			Array.from({ length: collection.songCount }, (_, songIndex) => {
				const seed = SONG_SEEDS[(index + songIndex) % SONG_SEEDS.length];

				return {
					id: `${collection.id}-song-${songIndex + 1}`,
					title: seed?.title ?? 'Untitled',
					artist: collection.artist ?? seed?.owner ?? 'Unknown artist',
					durationSeconds: SAMPLE_DURATION_SECONDS
				};
			})
		])
	);
}

function createUsers(): AdminUser[] {
	return USER_SEEDS.map((user, index) => ({
		...user,
		id: user.role === 'administrator' ? layoutUser.sub : `illustrative-admin-user-${index + 1}`
	}));
}

function createActivity(): AdminActivityEntry[] {
	return ACTIVITY_SEEDS.map((entry, index) => ({
		...entry,
		id: `illustrative-admin-activity-${index + 1}`,
		actor: 'ZITADEL Admin'
	}));
}

// Display-only content from the Figma admin frames for the demo preview. None of these ids or
// figures may reach the backend or be presented as real catalog data.
export function createAdminLayoutFixture(): AdminCatalog {
	const users = createUsers();
	const playlists = createPlaylists(users);
	const albums = createAlbums(users);

	return {
		totals: { songs: 1284, playlists: 316, albums: 94 },
		songs: createSongs(users),
		playlists,
		albums,
		collectionSongs: {
			...createCollectionSongs(playlists.map((playlist) => ({ ...playlist, artist: null }))),
			...createCollectionSongs(albums.map((album) => ({ ...album, artist: album.owner })))
		},
		users,
		activity: createActivity(),
		storage: {
			capacityBytes: 100_000_000_000,
			categories: [
				{
					id: 'audio',
					label: 'Audio files',
					compactLabel: 'Audio',
					bytes: 38_600_000_000,
					fileCount: 1284
				},
				{
					id: 'images',
					label: 'Images & covers',
					compactLabel: 'Images',
					bytes: 6_200_000_000,
					fileCount: 1410
				},
				{
					id: 'metadata',
					label: 'Lyrics & metadata',
					compactLabel: 'Lyrics',
					bytes: 1_300_000_000,
					fileCount: null
				}
			]
		}
	};
}
