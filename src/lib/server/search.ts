import { error } from '@sveltejs/kit';

import type { components } from '#lib/api/schema.d.ts';
import type { createTypedApiClient } from '#lib/server/api-client';
import { unwrapApiResponse } from '#lib/server/api-client';
import { toCatalogTrack } from '#lib/data/tracks';

import { isGenre, type Genre } from '#lib/data/upload';

const SEARCH_PAGE_SIZE = 24;
const MAX_API_PAGE_NUMBER = 2147483647;

type ApiSchemas = components['schemas'];

type TrackSearchItem = {
	track: Pick<ApiSchemas['TrackApplicationResponse'], 'id' | 'title' | 'artist' | 'duration'> & {
		audioStatus?: string;
	};
};

export function readSearchParameters(url: URL) {
	const pageValue = url.searchParams.get('page') ?? '1';
	const pageNumber = Number(pageValue);

	if (
		!/^\d+$/.test(pageValue) ||
		!Number.isSafeInteger(pageNumber) ||
		pageNumber < 1 ||
		pageNumber > MAX_API_PAGE_NUMBER
	) {
		error(400, 'Invalid search page.');
	}

	const genre = url.searchParams.get('genre');
	if (genre !== null && !isGenre(genre)) {
		error(400, 'Invalid search genre.');
	}

	return {
		...(genre ? { genre } : {}),
		query: (url.searchParams.get('query') ?? url.searchParams.get('q') ?? '').trim(),
		pageNumber
	};
}

export async function loadSearchPage(options: {
	api: ReturnType<typeof createTypedApiClient>;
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

	if (
		!Array.isArray(result?.items) ||
		!isNonnegativeInteger(result.pageNumber) ||
		Number(result.pageNumber) !== pageNumber ||
		!isNonnegativeInteger(result.totalItemCount) ||
		Number(result.totalItemCount) < result.items.length ||
		typeof result.hasNextPage !== 'boolean' ||
		typeof result.hasPreviousPage !== 'boolean' ||
		(result.hasNextPage && !result.items.length)
	) {
		error(502, 'Musify returned invalid search pagination.');
	}

	try {
		return {
			query,
			...(genre ? { genre } : {}),
			pageNumber,
			totalItemCount: Number(result.totalItemCount),
			hasNextPage: result.hasNextPage,
			tracks: result.items.map((item) => {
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

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonnegativeInteger(value: unknown): boolean {
	if (typeof value !== 'number' && typeof value !== 'string') {
		return false;
	}

	if (typeof value === 'string' && !/^\d+$/.test(value)) {
		return false;
	}

	return Number.isSafeInteger(Number(value)) && Number(value) >= 0;
}
