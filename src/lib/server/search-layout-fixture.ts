// Source content from Figma Search - AllSongs (55:3601); no sample audio is available.
const sourceSongs = [
	['Midnight City', 'M83'],
	['Midnight Rain', 'Taylor Swift'],
	['Midnight Sky', 'Miley Cyrus'],
	['Midnight', 'Coldplay'],
	['Midnight Pretenders', 'Tomoko Aran'],
	['Midnight Train to Georgia', 'Gladys Knight & the Pips'],
	['Midnight Rider', 'The Allman Brothers Band'],
	['Midnight at the Oasis', 'Maria Muldaur'],
	['Midnight Special', 'Creedence Clearwater Revival'],
	['After Midnight', 'Eric Clapton'],
	['Midnight Memories', 'One Direction'],
	['Midnight Blue', 'Electric Light Orchestra'],
	['Midnight Sun', 'Zara Larsson'],
	['Midnight Love', 'girl in red'],
	['Midnight Train', 'Sam Smith'],
	['Midnight Rambler', 'The Rolling Stones'],
	['Midnight Confessions', 'The Grass Roots'],
	['Midnight Cowboy', 'John Barry'],
	['Midnight Moonlight', 'Jerry Garcia Band'],
	['Midnight in Harlem', 'Tedeschi Trucks Band'],
	['Midnight Man', 'James Gang'],
	['Midnight', 'Red Hot Chili Peppers'],
	['Midnight Caller', 'Badfinger'],
	['The Midnight Special', 'Lead Belly']
];

export function createSearchLayoutFixture(query: string) {
	const tracks = sourceSongs
		.filter(([title]) => !query || title.toLowerCase().includes(query.toLowerCase()))
		.map(([title, artist], index) => ({
			id: `search-sample-${index}`,
			title,
			artist,
			durationSeconds: 0
		}));

	return {
		query,
		genre: undefined as string | undefined,
		pageNumber: 1,
		totalItemCount: tracks.length,
		// Keeps the infinite-scroll sentinel so the illustrative page can show its loading state.
		hasNextPage: true,
		tracks
	};
}
