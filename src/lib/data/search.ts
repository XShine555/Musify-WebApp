import type { HasNextItemPage } from '#lib/types/pagination';

export type SearchPage<Item> = HasNextItemPage<Item> & {
	query: string;
};

/** How many results each category has for one search. */
export type SearchCounts = {
	songs: number;
	albums: number;
	playlists: number;
	users: number;
};

export type SearchUser = {
	id: string;
	name: string;
	subtitle: string;
};

/**
 * Validates a search page returned by one of this app's API routes. The song, album and user
 * endpoints share the pagination fields and name their list differently, so the caller gives the list key.
 */
export function parseSearchPage<Item>(
	value: unknown,
	options: { itemsKey: string; isItem: (item: unknown) => item is Item }
): SearchPage<Item> {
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
		!(options.itemsKey in value)
	) {
		throw new Error('Invalid search page response.');
	}

	const items: unknown = Reflect.get(value, options.itemsKey);

	if (
		!Array.isArray(items) ||
		!items.every(options.isItem) ||
		(value.hasNextPage && !items.length)
	) {
		throw new Error('Invalid search page response.');
	}

	return {
		query: value.query,
		pageNumber: value.pageNumber,
		totalItemCount: value.totalItemCount,
		hasNextPage: value.hasNextPage,
		items
	};
}

export function isSearchUser(value: unknown): value is SearchUser {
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
