/**
 * Sample content of the development demo, taken from the Figma screens and shaped like the API
 * answers so the pages load it through their real code. None of it is a real catalog.
 */
import type { components } from '#lib/api/schema';
import { toCatalogTrack } from '#lib/data/tracks';
import { DEMO_USER } from '#lib/server/demo-session';
import type { DemoPlayback } from '#lib/player/preview-playback-controller';

type Schemas = components['schemas'];
type Track = Schemas['TrackResponse'];
type Album = Schemas['AlbumResponse'];
type Playlist = Schemas['PlayListResponse'];
type Genre = Schemas['Genre'];

const CREATED_AT = '2026-10-09T00:00:00Z';
const DAY_MS = 24 * 60 * 60 * 1000;

function createId(group: string, index: number): string {
	return `${group.padEnd(8, '0')}-0000-4000-8000-${String(index).padStart(12, '0')}`;
}

function daysBeforeRelease(days: number): string {
	return new Date(Date.UTC(2026, 9, 28) - days * DAY_MS).toISOString();
}

export const USERS = [
	DEMO_USER.name,
	'Alex Rivera',
	'María Soler',
	'Iris Park',
	'Marina Solís',
	'Liam Park',
	'Nora Vega',
	'Diego Ruiz',
	'Amara Johnson',
	'Mika Tanaka',
	'The Midnight',
	'Midnight Kids',
	'Midnight Waves'
].map((name, index) => ({
	id: String(Number(DEMO_USER.sub) + index),
	name,
	firstName: null,
	secondName: null,
	profilePictureUrl: null,
	createdAt: CREATED_AT,
	updatedAt: CREATED_AT
})) satisfies Schemas['UserResponse'][];

function userName(id: string): string {
	return USERS.find((user) => user.id === id)?.name ?? DEMO_USER.name;
}

function userId(name: string): string {
	return USERS.find((user) => user.name === name)?.id ?? DEMO_USER.sub;
}

const MARINA_ID = userId('Marina Solís');

type TrackSeed = {
	title: string;
	artist: string;
	duration?: number;
	tags?: Genre[];
	album?: string;
	changes?: Partial<Track>;
};

function createTracks(group: string, ownerUserId: string, seeds: readonly TrackSeed[]): Track[] {
	return seeds.map(({ title, artist, duration = 200, tags = ['Pop'], album, changes }, index) => ({
		id: createId(group, index),
		title,
		artist,
		audioStatus: 'Completed',
		duration,
		listensCount: 0,
		createdAt: daysBeforeRelease(index * 4),
		updatedAt: CREATED_AT,
		ownerUserId,
		tags,
		isExplicit: false,
		coAuthors: [],
		role: ownerUserId === DEMO_USER.sub ? 'Owner' : 'None',
		albums: album ? [{ id: albumId(album), title: album }] : [],
		...changes
	}));
}

const ALBUM_SEEDS: readonly { title: string; ownerUserId: string }[] = [
	{ title: "Hurry Up, We're Dreaming", ownerUserId: DEMO_USER.sub },
	{ title: 'Depression Cherry', ownerUserId: DEMO_USER.sub },
	{ title: 'Un Verano Sin Ti', ownerUserId: DEMO_USER.sub },
	{ title: 'Fine Line', ownerUserId: DEMO_USER.sub },
	{ title: 'Between Lights', ownerUserId: MARINA_ID },
	{ title: 'Horizon', ownerUserId: MARINA_ID },
	{ title: 'Near the Sea', ownerUserId: MARINA_ID },
	{ title: 'Echoes', ownerUserId: MARINA_ID },
	{ title: 'Midnights', ownerUserId: userId('The Midnight') },
	{ title: 'Midnight Memories', ownerUserId: userId('Midnight Kids') },
	{ title: 'Midnight Marauders', ownerUserId: userId('Midnight Waves') }
];

function albumId(title: string): string {
	return createId(
		'a1b',
		ALBUM_SEEDS.findIndex((album) => album.title === title)
	);
}

// Figma 13:973 and 55:3990.
const FAVORITE_SEEDS: readonly TrackSeed[] = [
	{
		title: 'Midnight City',
		artist: 'M83',
		duration: 243,
		tags: ['Synthpop', 'Indie'],
		album: "Hurry Up, We're Dreaming",
		changes: { coAuthors: [{ userId: userId('Alex Rivera'), name: 'Alex Rivera' }] }
	},
	{
		title: 'Space Song',
		artist: 'Beach House',
		duration: 320,
		tags: ['Atmospheric'],
		album: 'Depression Cherry',
		changes: { isExplicit: true }
	},
	{
		title: 'Aurora',
		artist: 'Alex',
		duration: 198,
		tags: ['Indie', 'Ambient'],
		changes: { audioStatus: 'Pending' }
	},
	{
		title: 'Something for You',
		artist: 'Alex',
		duration: 164,
		changes: { audioStatus: 'Failed' }
	},
	{
		title: 'Ojitos Lindos',
		artist: 'Bad Bunny',
		duration: 258,
		tags: ['Latin', 'Pop'],
		album: 'Un Verano Sin Ti'
	},
	{
		title: 'Horizon',
		artist: 'Alex',
		duration: 232,
		tags: ['AlternativeRock'],
		changes: { audioStatus: 'Pending' }
	},
	{ title: 'Golden', artist: 'Harry Styles', duration: 208, album: 'Fine Line' }
];

export const FAVORITE_TRACKS = createTracks('fa0', DEMO_USER.sub, FAVORITE_SEEDS);

const UPLOADED_TRACKS = createTracks(
	'0ed',
	DEMO_USER.sub,
	[
		{ title: 'Hello', duration: 243 },
		{ title: 'I Really Want to Stay at Your House', duration: 247 },
		{ title: 'Substance', duration: 214 },
		{ title: "Day 'N' Nite", duration: 221 },
		{ title: 'PERFuMITO NUEVO', duration: 198 },
		{ title: 'Yung Lean – Ginseng Strip 2002', duration: 143 },
		{ title: 'BZRP Music Sessions #56/66', duration: 186 },
		{ title: 'Raging Wolf', duration: 166 }
	].map((seed) => ({ ...seed, artist: DEMO_USER.name }))
);

export const RECENT_TRACKS = createTracks('4ec', userId('Iris Park'), [
	{ title: 'Midnight City', artist: 'M83', duration: 243 },
	{ title: 'Something About Us', artist: 'Daft Punk', duration: 232 },
	{ title: 'Sunset Lover', artist: 'Petit Biscuit', duration: 237 },
	{ title: 'Space Song', artist: 'Beach House', duration: 320 },
	{ title: 'A Walk', artist: 'Tycho', duration: 316 },
	{ title: 'Blinding Lights', artist: 'The Weeknd' },
	{ title: 'BIRDS OF A FEATHER', artist: 'Billie Eilish', duration: 210 },
	{ title: 'Ojitos Lindos', artist: 'Bad Bunny' },
	{ title: 'Instant Crush', artist: 'Daft Punk' },
	{ title: 'Golden', artist: 'Harry Styles' }
]);

const MARINA_TRACKS = createTracks(
	'3a4',
	MARINA_ID,
	[
		'Tide',
		'Breeze',
		'Vertigo',
		'On the Other Side',
		'Between Lights',
		'Horizon',
		'Near the Sea',
		'Echoes',
		'One More Night',
		'Sleepless',
		'Slow Burn',
		'Against the Light',
		'Zero Gravity',
		'Passing By',
		'Rainy Days',
		'Start Again'
	].map((title, index) => ({
		title,
		artist: 'Marina Solís',
		duration: 180 + index * 7,
		album: ['Between Lights', 'Horizon', 'Near the Sea', 'Echoes'][index % 4]
	}))
);

// Figma Search - AllSongs (55:3601).
const SEARCH_TRACKS = createTracks('5ea', userId('The Midnight'), [
	{ title: 'Midnight City', artist: 'M83' },
	{ title: 'Midnight Rain', artist: 'Taylor Swift', album: 'Midnights' },
	{ title: 'Midnight Sky', artist: 'Miley Cyrus' },
	{ title: 'Midnight', artist: 'Coldplay' },
	{ title: 'Midnight Pretenders', artist: 'Tomoko Aran' },
	{ title: 'Midnight Train to Georgia', artist: 'Gladys Knight & the Pips', tags: ['Soul'] },
	{ title: 'Midnight Rider', artist: 'The Allman Brothers Band', tags: ['Rock'] },
	{ title: 'Midnight at the Oasis', artist: 'Maria Muldaur' },
	{ title: 'Midnight Special', artist: 'Creedence Clearwater Revival', tags: ['Rock'] },
	{ title: 'After Midnight', artist: 'Eric Clapton', tags: ['Blues'] },
	{ title: 'Midnight Memories', artist: 'One Direction', album: 'Midnight Memories' },
	{ title: 'Midnight Blue', artist: 'Electric Light Orchestra' },
	{ title: 'Midnight Sun', artist: 'Zara Larsson' },
	{ title: 'Midnight Love', artist: 'girl in red', tags: ['Indie'] },
	{ title: 'Midnight Train', artist: 'Sam Smith' },
	{ title: 'Midnight Rambler', artist: 'The Rolling Stones', tags: ['Rock'] },
	{ title: 'Midnight Confessions', artist: 'The Grass Roots' },
	{ title: 'Midnight Cowboy', artist: 'John Barry', tags: ['Soundtrack'] },
	{ title: 'Midnight Moonlight', artist: 'Jerry Garcia Band', tags: ['Folk'] },
	{ title: 'Midnight in Harlem', artist: 'Tedeschi Trucks Band', tags: ['Blues'] },
	{ title: 'Midnight Man', artist: 'James Gang', tags: ['Rock'] },
	{ title: 'Midnight', artist: 'Red Hot Chili Peppers', tags: ['Rock'] },
	{ title: 'Midnight Caller', artist: 'Badfinger' },
	{ title: 'The Midnight Special', artist: 'Lead Belly', tags: ['Blues'] }
]);

/** Every song, in the order an empty search lists them. */
export const TRACKS: readonly Track[] = [
	...SEARCH_TRACKS,
	...FAVORITE_TRACKS,
	...UPLOADED_TRACKS,
	...MARINA_TRACKS,
	...RECENT_TRACKS
];

/** Invitations of a song, which only its owner sees; accepted ones are also in the song itself. */
export const PENDING_COAUTHORS: Record<string, string> = {
	[FAVORITE_TRACKS[0].id]: 'Nora Vega',
	[FAVORITE_TRACKS[1].id]: 'Liam Park'
};

/** What the player shows when the demo opens. */
export const INITIAL_PLAYBACK: DemoPlayback = {
	track: toCatalogTrack(UPLOADED_TRACKS[7]),
	positionSeconds: 19,
	volume: 0.67,
	devices: [
		{ id: 'demo-web', name: 'Chrome on Windows', type: 'Web', isActive: true },
		{ id: 'demo-desktop', name: 'Studio PC', type: 'Desktop', isActive: false },
		{ id: 'demo-mobile', name: 'Pixel 8', type: 'Mobile', isActive: false }
	],
	thisDeviceId: 'demo-web'
};

export const ALBUMS: Album[] = ALBUM_SEEDS.map(({ title, ownerUserId }) => ({
	id: albumId(title),
	title,
	description: null,
	releaseYear: null,
	ownerUserId,
	ownerName: userName(ownerUserId),
	trackCount: albumTracks(albumId(title)).length,
	smallImageKeyName: null,
	mediumImageKeyName: null,
	largeImageKeyName: null,
	createdAt: CREATED_AT,
	updatedAt: CREATED_AT,
	coverTrackIds: []
}));

export function albumTracks(id: string): Track[] {
	return TRACKS.filter((track) => track.albums.some((album) => album.id === id));
}

const MIX_SEEDS: readonly Pick<Schemas['MixApplicationResponse'], 'kind' | 'title' | 'subtitle'>[] =
	[
		{
			kind: 'Discovery',
			title: 'Descubrimiento',
			subtitle: 'Canciones de tu biblioteca que todavía no has escuchado.'
		},
		{
			kind: 'Daily',
			title: 'Tu mezcla diaria',
			subtitle: 'Lo que más escuchas, con alguna sorpresa de tu biblioteca.'
		}
	];

/** One mix of each kind, as the API makes them. It sends its own texts, which this app replaces. */
export const MIXES: Schemas['MixApplicationResponse'][] = MIX_SEEDS.map((seed, index) => ({
	...seed,
	id: createId('31c', index),
	itemCount: 3,
	items: RECENT_TRACKS.slice(index, index + 3).map((track) => ({
		trackId: track.id,
		title: track.title,
		artist: track.artist,
		durationSeconds: track.duration,
		listensCount: 0
	}))
}));

type DemoPlaylist = {
	playlist: Playlist;
	tracks: readonly Schemas['AddedTrackResponse'][];
};

/** The songs of a list with the date each one entered it, the newest last. */
export function withAddedDates(tracks: readonly Track[]): Schemas['AddedTrackResponse'][] {
	return tracks.map((track, index) => ({
		...track,
		addedAt: daysBeforeRelease((tracks.length - index) * 5)
	}));
}

const PLAYLIST_SEEDS: readonly {
	name: string;
	ownerUserId: string;
	role: Playlist['role'];
	tracks: readonly Track[];
}[] = [
	{
		name: 'Hola',
		ownerUserId: DEMO_USER.sub,
		role: 'Owner',
		tracks: [UPLOADED_TRACKS[1], UPLOADED_TRACKS[0]]
	},
	{
		name: 'Late night drive',
		ownerUserId: DEMO_USER.sub,
		role: 'Owner',
		tracks: RECENT_TRACKS.slice(0, 7)
	},
	{ name: 'Sunny Days', ownerUserId: DEMO_USER.sub, role: 'Owner', tracks: [] },
	{
		name: 'At Peace',
		ownerUserId: DEMO_USER.sub,
		role: 'CoAuthor',
		tracks: MARINA_TRACKS.slice(0, 5)
	},
	{
		name: 'In the Dim Light',
		ownerUserId: MARINA_ID,
		role: 'None',
		tracks: MARINA_TRACKS.slice(0, 14)
	},
	{
		name: 'Summer Route',
		ownerUserId: MARINA_ID,
		role: 'None',
		tracks: SEARCH_TRACKS.slice(0, 22)
	},
	{ name: 'Sunday Calm', ownerUserId: MARINA_ID, role: 'None', tracks: MARINA_TRACKS.slice(2, 13) },
	{ name: 'New Finds', ownerUserId: MARINA_ID, role: 'None', tracks: SEARCH_TRACKS },
	{ name: 'Favorites', ownerUserId: MARINA_ID, role: 'None', tracks: MARINA_TRACKS.slice(0, 4) }
];

export const PLAYLISTS: readonly DemoPlaylist[] = PLAYLIST_SEEDS.map(
	({ name, ownerUserId, role, tracks }, index) => ({
		tracks: withAddedDates(tracks),
		playlist: {
			id: createId('b1a', index),
			name,
			description: null,
			smallImageKeyName: null,
			mediumImageKeyName: null,
			largeImageKeyName: null,
			ownerUserId,
			ownerName: userName(ownerUserId),
			visibility: role === 'None' ? 'Public' : 'Private',
			createdAt: CREATED_AT,
			updatedAt: CREATED_AT,
			trackCount: tracks.length,
			coverTrackIds: [],
			coAuthors: [],
			role
		}
	})
);

/** What an administrator chose for Home. */
export const FEATURED_PLAYLIST: DemoPlaylist = PLAYLISTS[6];

export const LISTENING_STATS: Schemas['ListeningStatsResponse'] = {
	tracksThisWeek: 24,
	secondsThisWeek: 30_900,
	streakDays: 7
};

export const GENRE_OPTIONS: Schemas['AvailableGenreResponse'][] = [
	{ genre: 'Indie', incompatibleWith: [] },
	{ genre: 'Ambient', incompatibleWith: ['Rock'] },
	{ genre: 'Rock', incompatibleWith: ['Ambient'] },
	{ genre: 'Pop', incompatibleWith: [] },
	{ genre: 'Electronic', incompatibleWith: [] },
	{ genre: 'Lofi', incompatibleWith: [] },
	{ genre: 'HipHop', incompatibleWith: [] },
	{ genre: 'Synthpop', incompatibleWith: [] },
	{ genre: 'Atmospheric', incompatibleWith: [] },
	{ genre: 'Latin', incompatibleWith: [] },
	{ genre: 'AlternativeRock', incompatibleWith: [] },
	{ genre: 'Alternative', incompatibleWith: [] },
	{ genre: 'Jazz', incompatibleWith: [] }
];

export const NOTIFICATIONS: Schemas['NotificationResponse'][] = [
	{
		id: createId('c0d', 0),
		type: 'CoAuthorInvitationReceived',
		actorUserId: userId('Alex Rivera'),
		actorName: 'Marco Díaz',
		resourceKind: 'Track',
		resourceId: SEARCH_TRACKS[2].id,
		resourceName: 'Raging Wolf',
		createdAt: new Date(Date.now() - 5 * 60_000).toISOString(),
		readAt: null
	},
	{
		id: createId('c0d', 1),
		type: 'CoAuthorInvitationAccepted',
		actorUserId: userId('María Soler'),
		actorName: 'Ana Ruiz',
		resourceKind: 'PlayList',
		resourceId: createId('b1a', 1),
		resourceName: 'Late Night Drive',
		createdAt: new Date(Date.now() - 2 * 60 * 60_000).toISOString(),
		readAt: null
	},
	{
		id: createId('c0d', 2),
		type: 'CoAuthorLeft',
		actorUserId: userId('Iris Park'),
		actorName: 'Luis Vega',
		resourceKind: 'Track',
		resourceId: SEARCH_TRACKS[4].id,
		resourceName: 'Sunset Lover',
		createdAt: new Date(Date.now() - 3 * DAY_MS).toISOString(),
		readAt: new Date(Date.now() - 2 * DAY_MS).toISOString()
	}
];

// The administration frames show their own catalog.
const ADMIN_SONG_SEEDS: readonly { title: string; owner: string; tags: Genre[] }[] = [
	{ title: 'Midnight Echo', owner: 'Alex Rivera', tags: ['Electronic', 'Indie'] },
	{ title: 'Luz de la Ciudad', owner: 'María Soler', tags: ['Pop', 'Indie'] },
	{ title: 'Neon Coast', owner: 'Liam Park', tags: ['Alternative'] },
	{ title: 'Dancing in the Rain', owner: 'Nora Vega', tags: ['Pop'] },
	{ title: 'Parallel Lines', owner: 'Iris Park', tags: ['Indie'] },
	{ title: 'Sol de medianoche', owner: 'Diego Ruiz', tags: ['Pop', 'Indie'] },
	{ title: 'Golden Hour', owner: 'Amara Johnson', tags: ['Indie'] },
	{ title: 'Nocturne', owner: 'Mika Tanaka', tags: ['Jazz'] },
	{ title: 'Paper Planes', owner: 'Alex Rivera', tags: ['Indie'] },
	{ title: 'Costa Brava', owner: 'María Soler', tags: ['Pop'] },
	{ title: 'Low Tide', owner: 'Liam Park', tags: ['Alternative'] },
	{ title: 'Velvet Sky', owner: 'Nora Vega', tags: ['Pop', 'Indie'] },
	{ title: 'Static Bloom', owner: 'Iris Park', tags: ['Electronic'] },
	{ title: 'Camino al Mar', owner: 'Diego Ruiz', tags: ['Pop'] },
	{ title: 'First Light', owner: 'Amara Johnson', tags: ['Indie'] },
	{ title: 'Blue Hour', owner: 'Mika Tanaka', tags: ['Jazz'] },
	{ title: 'Afterglow', owner: 'Alex Rivera', tags: ['Electronic', 'Indie'] },
	{ title: 'Ciudad Dormida', owner: 'María Soler', tags: ['Indie'] },
	{ title: 'Highway Lights', owner: 'Liam Park', tags: ['Alternative'] },
	{ title: 'Soft Rain', owner: 'Nora Vega', tags: ['Pop'] }
];

export const ADMIN_TRACKS: Schemas['AdminTrackResponse'][] = ADMIN_SONG_SEEDS.map(
	({ title, owner, tags }, index) => ({
		id: createId('ad1', index),
		title,
		ownerUserId: userId(owner),
		ownerName: owner,
		tags,
		isExplicit: index === 2,
		duration: 222,
		audioStatus: 'Completed',
		lifeCycleStatus: 'Active',
		createdAt: daysBeforeRelease(index * 3),
		updatedAt: CREATED_AT,
		coAuthors: index === 0 ? [{ userId: userId('María Soler'), name: 'María Soler' }] : []
	})
);

export const ADMIN_PLAYLISTS: Schemas['AdminPlayListResponse'][] = (
	[
		{ name: 'Noches Indie', ownerName: 'María Soler', trackCount: 12, visibility: 'Public' },
		{ name: 'Late Night Drives', ownerName: 'Alex Rivera', trackCount: 18, visibility: 'Public' },
		{ name: 'Soft Focus', ownerName: 'Nora Vega', trackCount: 9, visibility: 'Private' }
	] as const
).map((playlist, index) => ({
	...playlist,
	id: createId('ad2', index),
	isFeatured: index === 0,
	description: null,
	ownerUserId: userId(playlist.ownerName),
	lifeCycleStatus: 'Active',
	createdAt: CREATED_AT,
	updatedAt: CREATED_AT,
	coAuthors: []
}));

export const ADMIN_ALBUMS: Schemas['AdminAlbumResponse'][] = [
	{ title: 'Midnight Echoes', ownerName: 'Alex Rivera', trackCount: 8 },
	{ title: 'Luces de la Ciudad', ownerName: 'María Soler', trackCount: 6 },
	{ title: 'Parallel Lines', ownerName: 'Iris Park', trackCount: 5 }
].map((album, index) => ({
	...album,
	id: createId('ad3', index),
	description: null,
	releaseYear: null,
	ownerUserId: userId(album.ownerName),
	lifeCycleStatus: 'Active',
	createdAt: CREATED_AT,
	updatedAt: CREATED_AT
}));

/** The songs of an administered playlist or album: as many as its count, from the catalog. */
export function adminCollectionTracks(
	collection: { trackCount: number | string } | undefined
): Schemas['AdminCollectionTracksResponse'] | undefined {
	return (
		collection && {
			tracks: ADMIN_TRACKS.slice(0, Number(collection.trackCount)).map(
				({ id, title, ownerUserId, ownerName, duration }) => ({
					id,
					title,
					ownerUserId,
					ownerName,
					duration
				})
			)
		}
	);
}

export const ADMIN_ACTIVITY: Schemas['AdminActivityResponse'][] = (
	[
		{
			resourceKind: 'Track',
			resourceName: 'Midnight Echo',
			change: 'Updated',
			reason: 'Corrected the song title',
			occurredAt: '2026-10-21T14:32:00Z'
		},
		{
			resourceKind: 'Track',
			resourceName: 'Luz de la Ciudad',
			change: 'OwnerTransferred',
			reason: 'Moved to its author',
			occurredAt: '2026-10-21T11:08:00Z'
		},
		{
			resourceKind: 'PlayList',
			resourceName: 'Noches Indie',
			change: 'Updated',
			reason: 'Updated its description',
			occurredAt: '2026-10-20T16:45:00Z'
		}
	] as const
).map((entry, index) => ({
	...entry,
	id: createId('ad4', index),
	resourceId: createId('ad1', index),
	actorUserId: DEMO_USER.sub,
	actorName: DEMO_USER.name
}));

export const ADMIN_STORAGE: Schemas['StorageUsageResponse'] = {
	capacityBytes: 100_000_000_000,
	usedBytes: 46_100_000_000,
	audioBytes: 38_600_000_000,
	imageBytes: 6_200_000_000,
	metadataBytes: 1_300_000_000,
	measuredAt: CREATED_AT,
	audioFileCount: 1284,
	imageFileCount: 1410,
	metadataFileCount: null
};
