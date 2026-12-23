import { error } from '@sveltejs/kit';

import { toCatalogTrack } from '#lib/data/tracks';
import { isGenre, type Genre } from '#lib/data/upload';
import { unwrapApiResponse, type ApiClient } from '#lib/server/api-client';
import {
	convertItems,
	readPageNumber,
	readSearchPage,
	readSearchText
} from '#lib/server/pagination';

const SEARCH_PAGE_SIZE = 24;

export function readSearchParameters(url: URL) {
	const pageNumber = readPageNumber(url);
	const genre = url.searchParams.get('genre');

	if (genre !== null && !isGenre(genre)) {
		error(400, 'Invalid search genre.');
	}

	return {
		...(genre ? { genre } : {}),
		query: readSearchText(url, { parameterNames: ['query', 'q'] }),
		pageNumber
	};
}

export async function loadSearchPage(options: {
	api: ApiClient;
	query: string;
	genre?: Genre;
	pageNumber: number;
	signal?: AbortSignal;
}) {
	const { api, query, genre, pageNumber, signal } = options;
	const result = unwrapApiResponse(
		await api.GET('/tracks', {
			params: {
				query: { name: query || undefined, genre, pageNumber, pageSize: SEARCH_PAGE_SIZE }
			},
			cache: 'no-store',
			signal
		})
	);

	const page = readSearchPage(result, {
		pageNumber,
		message: 'Musify returned invalid search pagination.'
	});

	try {
		return {
			query,
			...(genre ? { genre } : {}),
			pageNumber,
			totalItemCount: page.totalItemCount,
			hasNextPage: page.hasNextPage,
			tracks: convertItems(page.items, ({ track }) => ({
				...toCatalogTrack(track),
				playbackAvailable: track.audioStatus === 'Completed'
			}))
		};
	} catch {
		error(502, 'Musify returned invalid search tracks.');
	}
}
