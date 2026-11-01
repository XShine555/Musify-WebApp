import type { PlaylistSummary } from '../data/playlists';
import type { CatalogTrack } from '../types/music';

export function createLibraryLayoutFixture(): PlaylistSummary[] {
	return ['Late night drive', 'Sunny Days', 'At Peace', 'Discoveries'].map((name, index) => ({
		id: `playlist-${index}`,
		name,
		description: index === 0 ? 'For when the city goes dark and the music plays on.' : null,
		visibility: 'Private',
		updatedAt: '2026-10-09T00:00:00Z',
		trackCount: [7, 18, 32, 15][index]
	}));
}

export function createPlaylistLayoutTracks(): CatalogTrack[] {
	return [
		{ id: 'midnight', title: 'Midnight City', artist: 'M83', durationSeconds: 243 },
		{ id: 'space', title: 'Space Song', artist: 'Beach House', durationSeconds: 320 },
		{ id: 'aurora', title: 'Aurora', artist: 'Alex', durationSeconds: 198 },
		{ id: 'something-for-you', title: 'Something for You', artist: 'Alex', durationSeconds: 164 },
		{ id: 'ojitos', title: 'Ojitos Lindos', artist: 'Bad Bunny', durationSeconds: 258 },
		{ id: 'horizon', title: 'Horizon', artist: 'Alex', durationSeconds: 232 },
		{ id: 'golden', title: 'Golden', artist: 'Harry Styles', durationSeconds: 208 }
	];
}
