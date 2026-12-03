const DISPLAY_NAMES: Record<string, string> = {
	HipHop: 'Hip Hop',
	RnB: 'R&B',
	DrumAndBass: 'Drum and Bass',
	KPop: 'K-Pop',
	Lofi: 'Lo-fi',
	Edm: 'EDM',
	Idm: 'IDM',
	RockAndRoll: 'Rock and Roll'
};

export function genreDisplayName(genre: string): string {
	return Object.hasOwn(DISPLAY_NAMES, genre)
		? DISPLAY_NAMES[genre]
		: genre.replace(/([a-z0-9])([A-Z])/g, '$1 $2');
}
