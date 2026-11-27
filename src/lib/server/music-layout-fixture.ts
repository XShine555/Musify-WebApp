import type { CatalogTrack, ManagedTrack, TrackCoauthor } from '#lib/types/music';
import { createFavoritesLayoutFixture } from '#lib/server/favorites-layout-fixture';

// Display-only content from Figma 13:973 and 55:3990; never send these IDs to the API.
export function createMusicLayoutFixture(): ManagedTrack[] {
	const statuses: ManagedTrack['audioStatus'][] = [
		'Completed',
		'Completed',
		'Pending',
		'Failed',
		'Completed',
		'Pending',
		'Completed'
	];
	const genres = [
		'Synthpop, Indie',
		'Dream pop',
		'Indie, Ambient',
		'Pop',
		'Latin urban, Pop',
		'Alternative rock',
		'Pop'
	];
	const albums = [
		"Hurry Up, We're Dreaming",
		'Depression Cherry',
		'No album',
		'No album',
		'Un Verano Sin Ti',
		'No album',
		'Fine Line'
	];

	const coauthors: TrackCoauthor[][] = [
		[
			{ userId: 'sample-coauthor-0', name: 'Alex Rivera', status: 'Accepted' },
			{ userId: 'sample-coauthor-1', name: 'Nora Vega', status: 'Pending' }
		],
		[{ userId: 'sample-coauthor-2', name: 'Liam Park', status: 'Pending' }]
	];

	return createFavoritesLayoutFixture().map((track, index) => ({
		...track,
		ownerUserId: 'sample-owner',
		audioStatus: statuses[index],
		genres: genres[index].split(', '),
		isExplicit: index === 1,
		coauthors: coauthors[index] ?? [],
		createdAt: new Date(Date.UTC(2026, 9, 28 - index * 4)).toISOString(),
		albumTitle: albums[index]
	}));
}

export function createCreatedSongsLayoutFixture(): CatalogTrack[] {
	return [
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
		id: `created-sample-${index}`,
		title,
		artist: 'Marina Solís',
		durationSeconds: 0
	}));
}
