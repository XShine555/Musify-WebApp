import type { CatalogTrack } from '#lib/types/music';

export type SearchPage = {
	query: string;
	pageNumber: number;
	totalItemCount: number;
	hasNextPage: boolean;
	tracks: CatalogTrack[];
};

export type SearchUser = {
	id: string;
	name: string;
	subtitle: string;
};

export type SearchUserPage = {
	query: string;
	pageNumber: number;
	totalItemCount: number;
	hasNextPage: boolean;
	users: SearchUser[];
};

export function parseSearchPage(value: unknown): SearchPage {
	if (
		typeof value !== 'object' ||
		value === null ||
		!('query' in value) ||
		typeof value.query !== 'string' ||
		!('pageNumber' in value) ||
		typeof value.pageNumber !== 'number' ||
		!Number.isSafeInteger(value.pageNumber) ||
		value.pageNumber < 1 ||
		!('totalItemCount' in value) ||
		typeof value.totalItemCount !== 'number' ||
		!Number.isSafeInteger(value.totalItemCount) ||
		value.totalItemCount < 0 ||
		!('hasNextPage' in value) ||
		typeof value.hasNextPage !== 'boolean' ||
		!('tracks' in value) ||
		!Array.isArray(value.tracks) ||
		!value.tracks.every(isCatalogTrack) ||
		(value.hasNextPage && !value.tracks.length)
	) {
		throw new Error('Invalid search page response.');
	}

	return {
		query: value.query,
		pageNumber: value.pageNumber,
		totalItemCount: value.totalItemCount,
		hasNextPage: value.hasNextPage,
		tracks: value.tracks
	};
}

export function parseSearchUserPage(value: unknown): SearchUserPage {
	if (
		typeof value !== 'object' ||
		value === null ||
		!('query' in value) ||
		typeof value.query !== 'string' ||
		!('pageNumber' in value) ||
		typeof value.pageNumber !== 'number' ||
		!Number.isSafeInteger(value.pageNumber) ||
		value.pageNumber < 1 ||
		!('totalItemCount' in value) ||
		typeof value.totalItemCount !== 'number' ||
		!Number.isSafeInteger(value.totalItemCount) ||
		value.totalItemCount < 0 ||
		!('hasNextPage' in value) ||
		typeof value.hasNextPage !== 'boolean' ||
		!('users' in value) ||
		!Array.isArray(value.users) ||
		!value.users.every(isSearchUser) ||
		(value.hasNextPage && !value.users.length)
	) {
		throw new Error('Invalid user search page response.');
	}

	return {
		query: value.query,
		pageNumber: value.pageNumber,
		totalItemCount: value.totalItemCount,
		hasNextPage: value.hasNextPage,
		users: value.users
	};
}

function isCatalogTrack(value: unknown): value is CatalogTrack {
	return (
		typeof value === 'object' &&
		value !== null &&
		'id' in value &&
		typeof value.id === 'string' &&
		Boolean(value.id.trim()) &&
		'title' in value &&
		typeof value.title === 'string' &&
		'artist' in value &&
		typeof value.artist === 'string' &&
		'durationSeconds' in value &&
		typeof value.durationSeconds === 'number' &&
		Number.isFinite(value.durationSeconds) &&
		value.durationSeconds >= 0 &&
		(!('coverSrc' in value) || typeof value.coverSrc === 'string') &&
		(!('playbackAvailable' in value) || typeof value.playbackAvailable === 'boolean')
	);
}

function isSearchUser(value: unknown): value is SearchUser {
	return (
		typeof value === 'object' &&
		value !== null &&
		'id' in value &&
		typeof value.id === 'string' &&
		Boolean(value.id.trim()) &&
		'name' in value &&
		typeof value.name === 'string' &&
		'subtitle' in value &&
		typeof value.subtitle === 'string'
	);
}
