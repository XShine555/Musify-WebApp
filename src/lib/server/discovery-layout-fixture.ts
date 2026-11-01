export function createAlbumsLayoutFixture() {
	return [
		["Hurry Up, We're Dreaming", 'M83'],
		['Depression Cherry', 'Beach House'],
		['Un Verano Sin Ti', 'Bad Bunny'],
		['Fine Line', 'Harry Styles']
	].map(([title, artist], index) => ({
		id: 'album-sample-' + index,
		title,
		artist,
		ownerUserId: '1',
		trackCount: 0
	}));
}

export function createProfileLayoutFixture(userId: string) {
	return {
		user: {
			id: userId,
			name: 'Marina Solís',
			followersCount: 2418,
			followingCount: 318,
			isFollowing: false
		},
		playlists: [
			['In the Dim Light', 14],
			['Summer Route', 22],
			['Sunday Calm', 11],
			['New Finds', 36],
			['Favorites', 4]
		].map(([name, trackCount], index) => ({
			id: 'profile-playlist-sample-' + index,
			name: String(name),
			trackCount: Number(trackCount),
			description: null,
			visibility: 'Public' as const,
			updatedAt: '2026-10-09T00:00:00Z'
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
		albums: [
			['Midnights', 'Taylor Swift'],
			['Midnight Memories', 'One Direction'],
			['Midnight Marauders', 'A Tribe Called Quest']
		].map(([title, artist], index) => ({
			id: 'search-album-sample-' + index,
			title,
			artist,
			trackCount: 0,
			ownerUserId: '1'
		})),
		albumCount: 3,
		playlists: [
			['Midnight drive', 32],
			['Midnight focus', 18],
			['Midnight mood', 41]
		].map(([name, trackCount], index) => ({
			id: 'search-playlist-sample-' + index,
			ownerLabel: 'Alex',
			name: String(name),
			trackCount: Number(trackCount),
			description: null,
			visibility: 'Public' as const,
			updatedAt: '2026-10-09T00:00:00Z'
		})),
		playlistCount: 3,
		users: [
			['The Midnight', 'Artist · 124K followers'],
			['Midnight Kids', 'Artist'],
			['Midnight Waves', 'User · 1,320 followers']
		].map(([name, subtitle], index) => ({ id: String(index + 1), name, subtitle })),
		userCount: 3
	};
}
