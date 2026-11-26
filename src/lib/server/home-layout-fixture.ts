import type { CatalogTrack, PlaybackDevice } from '#lib/types/music';

export const layoutUser = { sub: 'layout-sample', name: 'ZITADEL Admin', email: '', picture: '' };

export function createHomeLayoutFixture() {
	const tracks: CatalogTrack[] = [
		{ id: 'midnight', title: 'Midnight City', artist: 'M83', durationSeconds: 243 },
		{ id: 'something', title: 'Something About Us', artist: 'Daft Punk', durationSeconds: 232 },
		{ id: 'sunset', title: 'Sunset Lover', artist: 'Petit Biscuit', durationSeconds: 237 },
		{ id: 'space', title: 'Space Song', artist: 'Beach House', durationSeconds: 320 },
		{ id: 'walk', title: 'A Walk', artist: 'Tycho', durationSeconds: 316 },
		{ id: 'lights', title: 'Blinding Lights', artist: 'The Weeknd', durationSeconds: 200 },
		{ id: 'birds', title: 'BIRDS OF A FEATHER', artist: 'Billie Eilish', durationSeconds: 210 },
		{ id: 'ojitos', title: 'Ojitos Lindos', artist: 'Bad Bunny', durationSeconds: 200 },
		{ id: 'crush', title: 'Instant Crush', artist: 'Daft Punk', durationSeconds: 200 },
		{ id: 'golden', title: 'Golden', artist: 'Harry Styles', durationSeconds: 200 }
	];
	const mixes = [
		{ id: 'frequency', title: 'Daily Frequency', subtitle: 'Your favorites, on one wavelength' },
		{ id: 'tide', title: 'Gentle Tide', subtitle: 'Slow down and go with the flow' },
		{ id: 'drive', title: 'Night Drive', subtitle: 'Get lost and find yourself' },
		{ id: 'summer', title: 'Summer Light', subtitle: 'Energy for every moment' },
		{ id: 'pulse', title: 'Electric Pulse', subtitle: 'Energy to keep going' },
		{ id: 'horizon', title: 'Open Horizon', subtitle: 'A moment to look beyond' }
	].map((mix) => ({ ...mix, tracks: [] as CatalogTrack[] }));
	const playlists = ['Late night drive', 'Sunny Days', 'At Peace'].map((title, index) => ({
		id: `playlist-${index}`,
		title,
		subtitle: 'Your playlist'
	}));

	const initialTrack: CatalogTrack = {
		id: 'raging-wolf',
		title: 'Raging Wolf',
		artist: 'ZITADEL Admin',
		durationSeconds: 166
	};
	const thisDeviceId = 'demo-web';
	const devices: PlaybackDevice[] = [
		{ id: thisDeviceId, name: 'Chrome on Windows', type: 'Web', isActive: true },
		{ id: 'demo-desktop', name: 'Studio PC', type: 'Desktop', isActive: false },
		{ id: 'demo-mobile', name: 'Pixel 8', type: 'Mobile', isActive: false }
	];

	return {
		stats: { newSongs: '24', listeningTime: '8h 35m', streak: '7 days' },
		recentTracks: tracks,
		mixes,
		playlists,
		featured: {
			playlist: {
				id: 'featured',
				title: 'Late Night Drive',
				subtitle: 'Synth-pop, dreamy indie and electronic sounds for late-night drives.'
			},
			metadata: '7 songs · 27 minutes',
			mostPlayedTracks: tracks.slice(0, 5)
		},
		initialPlayback: {
			tracks: [initialTrack],
			positionSeconds: 19,
			volume: 0.67,
			devices,
			thisDeviceId
		}
	};
}

export function createMixesLayoutFixture() {
	const home = createHomeLayoutFixture();

	return home.mixes.map((mix, index) => {
		const start = index % Math.max(1, home.recentTracks.length - 2);

		return {
			...mix,
			tracks: home.recentTracks.slice(start, start + 3)
		};
	});
}
