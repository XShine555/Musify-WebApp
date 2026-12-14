import { error } from '@sveltejs/kit';

import type { components } from '#lib/api/schema';
import { isRecord } from '#lib/data/guards';
import { toCatalogTrack } from '#lib/data/tracks';
import { isGenre, type Genre } from '#lib/data/upload';
import { unwrapApiResponse, type ApiClient } from '#lib/server/api-client';
import { readPageNumber, readSearchPage, readSearchText } from '#lib/server/pagination';

const SEARCH_PAGE_SIZE = 24;

type ApiSchemas = components['schemas'];

type TrackSearchItem = {
	track: Pick<ApiSchemas['TrackResponse'], 'id' | 'title' | 'artist' | 'duration'> & {
		audioStatus?: string;
	};
};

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
			tracks: page.items.map((item) => {
				const { track } = readTrackSearchItem(item);

				return {
					...toCatalogTrack(track),
					playbackAvailable: track.audioStatus === 'Completed'
				};
			})
		};
	} catch {
		error(502, 'Musify returned invalid search tracks.');
	}
}

function readTrackSearchItem(value: unknown): TrackSearchItem {
	if (!isTrackSearchItem(value)) {
		throw new Error('Musify returned an invalid search track item.');
	}

	return value;
}

function isTrackSearchItem(value: unknown): value is TrackSearchItem {
	if (!isRecord(value) || !isRecord(value.track)) {
		return false;
	}

	const track = value.track;

	return (
		typeof track.id === 'string' &&
		typeof track.title === 'string' &&
		(track.artist === null || typeof track.artist === 'string') &&
		(typeof track.duration === 'number' || typeof track.duration === 'string') &&
		(track.audioStatus === undefined || typeof track.audioStatus === 'string')
	);
}
