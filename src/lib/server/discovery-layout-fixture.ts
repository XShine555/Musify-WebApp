type PlaylistSample = { name: string; trackCount: number };

const PROFILE_PLAYLIST_SAMPLES: readonly PlaylistSample[] = [
	{ name: 'In the Dim Light', trackCount: 14 },
	{ name: 'Summer Route', trackCount: 22 },
	{ name: 'Sunday Calm', trackCount: 11 },
	{ name: 'New Finds', trackCount: 36 },
	{ name: 'Favorites', trackCount: 4 }
];

const SEARCH_ALBUM_SAMPLES: readonly { title: string; artist: string }[] = [
	{ title: 'Midnights', artist: 'Taylor Swift' },
	{ title: 'Midnight Memories', artist: 'One Direction' },
	{ title: 'Midnight Marauders', artist: 'A Tribe Called Quest' }
];

const SEARCH_PLAYLIST_SAMPLES: readonly PlaylistSample[] = [
	{ name: 'Midnight drive', trackCount: 32 },
	{ name: 'Midnight focus', trackCount: 18 },
	{ name: 'Midnight mood', trackCount: 41 }
];

const SEARCH_USER_SAMPLES: readonly { name: string; subtitle: string }[] = [
	{ name: 'The Midnight', subtitle: 'Artist · 124K followers' },
	{ name: 'Midnight Kids', subtitle: 'Artist' },
	{ name: 'Midnight Waves', subtitle: 'User · 1,320 followers' }
];

export function createProfileLayoutFixture(userId: string) {
	return {
		user: {
			id: userId,
			name: 'Marina Solís',
			followersCount: 2418,
			followingCount: 318,
			isFollowing: false
		},
		playlists: PROFILE_PLAYLIST_SAMPLES.map(({ name, trackCount }, index) => ({
			id: 'profile-playlist-sample-' + index,
			name,
			trackCount,
			description: null,
			visibility: 'Public' as const,
			updatedAt: '2026-10-09T00:00:00Z',
			role: 'None' as const
		})),
		tracks: ['Tide', 'Breeze', 'Vertigo', 'On the Other Side'].map((title, index) => ({
			id: 'profile-song-sample-' + index,
			title,
			artist: 'Marina Solís',
			durationSeconds: 0
		})),
		albums: ['Between Lights', 'Horizon', 'Near the Sea', 'Echoes'].map((title, index) => ({
			id: 'profile-album-sample-' + index,
			title,
			artist: 'Marina Solís',
			ownerUserId: userId,
			trackCount: 0
		}))
	};
}

export function createSearchOverviewFixture(
	tracks: { id: string; title: string; artist: string; durationSeconds: number }[]
) {
	return {
		topResult: tracks[0] ?? null,
		tracks: tracks.slice(1, 9),
		trackCount: Math.max(0, tracks.length - 1),
		albums: SEARCH_ALBUM_SAMPLES.map(({ title, artist }, index) => ({
			id: 'search-album-sample-' + index,
			title,
			artist,
			trackCount: 0,
			ownerUserId: '1'
		})),
		albumCount: 3,
		playlists: SEARCH_PLAYLIST_SAMPLES.map(({ name, trackCount }, index) => ({
			id: 'search-playlist-sample-' + index,
			ownerLabel: 'Alex',
			name,
			trackCount,
			description: null,
			visibility: 'Public' as const,
			updatedAt: '2026-10-09T00:00:00Z',
			role: 'None' as const
		})),
		playlistCount: 3,
		users: SEARCH_USER_SAMPLES.map(({ name, subtitle }, index) => ({
			id: String(index + 1),
			name,
			subtitle
		})),
		userCount: 3
	};
}
