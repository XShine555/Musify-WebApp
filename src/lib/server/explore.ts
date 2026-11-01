import { error } from '@sveltejs/kit';

import { isGenre } from '#lib/data/upload';
import { unwrapApiResponse, type createTypedApiClient } from '#lib/server/api-client';

export function genreLabel(genre: string) {
	return (
		(
			{
				HipHop: 'Hip hop',
				RnB: 'R&B',
				DrumAndBass: 'Drum and bass',
				KPop: 'K-pop',
				Lofi: 'Lo-fi'
			} as Record<string, string>
		)[genre] ?? genre
	);
}

export async function loadExplore(api: ReturnType<typeof createTypedApiClient>) {
	const genres = unwrapApiResponse(await api.GET('/genres', { cache: 'no-store' }));

	if (
		!Array.isArray(genres) ||
		genres.some(
			(item) =>
				!isGenre(item?.genre) ||
				!Number.isSafeInteger(Number(item.trackCount)) ||
				Number(item.trackCount) < 1
		)
	) {
		error(502, 'Musify returned invalid populated genres.');
	}

	return genres.map((item) => ({ genre: item.genre, label: genreLabel(item.genre) }));
}

export { exploreLayoutGenres } from '#lib/data/explore';
