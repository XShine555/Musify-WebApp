import type { Playlist } from '#lib/data/playlists';
import type { CatalogTrack } from '#lib/types/music';

export function createLibraryLayoutFixture(): Playlist[] {
	return [
		{
			id: 'playlist-0',
			name: 'Hola',
			description: null,
			visibility: 'Private',
			updatedAt: '2026-10-09T00:00:00Z',
			role: 'Owner',
			trackCount: 2
		}
	];
}

export function createPlaylistLayoutTracks(): CatalogTrack[] {
	return [
		{
			id: 'i-really-want-to-stay-at-your-house',
			title: 'I Really Want to Stay at Your House',
			artist: 'ZITADEL Admin',
			durationSeconds: 247
		},
		{ id: 'hello', title: 'Hello', artist: 'ZITADEL Admin', durationSeconds: 243 }
	];
}
