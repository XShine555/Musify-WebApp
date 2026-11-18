import type { CatalogTrack } from '#lib/types/music';

// Display-only content from Figma 53:414. These IDs must never reach the API.
export function createFavoritesLayoutFixture(): CatalogTrack[] {
	return [
		{ id: 'favorite-midnight', title: 'Midnight City', artist: 'M83', durationSeconds: 243 },
		{ id: 'favorite-space', title: 'Space Song', artist: 'Beach House', durationSeconds: 320 },
		{ id: 'favorite-aurora', title: 'Aurora', artist: 'Alex', durationSeconds: 198 },
		{ id: 'favorite-something', title: 'Something for You', artist: 'Alex', durationSeconds: 164 },
		{ id: 'favorite-ojitos', title: 'Ojitos Lindos', artist: 'Bad Bunny', durationSeconds: 258 },
		{ id: 'favorite-horizon', title: 'Horizon', artist: 'Alex', durationSeconds: 232 },
		{ id: 'favorite-golden', title: 'Golden', artist: 'Harry Styles', durationSeconds: 208 }
	];
}
