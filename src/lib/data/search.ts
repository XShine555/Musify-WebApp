import type { components } from '#lib/api/schema';
import {
	createGuard,
	isBoolean,
	isListOf,
	isNonnegativeNumber,
	isPositiveInteger,
	isRecord,
	isString,
	isText,
	parseCount,
	requireValid,
	type Guard
} from '#lib/data/guards';
import { isApiUserId } from '#lib/data/ids';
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
	followersCount: number;
};

const isSearchPageInfo = createGuard<Omit<SearchPage<unknown>, 'items'>>({
	query: isString,
	pageNumber: isPositiveInteger,
	totalItemCount: isNonnegativeNumber,
	hasNextPage: isBoolean
});

/**
 * Validates a search page returned by one of this app's API routes. The song, album, playlist and user
 * endpoints share the pagination fields and name their list differently, so the caller gives the list key.
 */
export function parseSearchPage<Item>(
	value: unknown,
	options: { itemsKey: string; isItem: Guard<Item> }
): SearchPage<Item> {
	const items: unknown = isRecord(value) ? value[options.itemsKey] : null;

	if (!isSearchPageInfo(value) || !isListOf(options.isItem)(items)) {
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

export const isSearchUser = createGuard<SearchUser>({
	id: isApiUserId,
	name: isText,
	followersCount: isNonnegativeNumber
});

export function toSearchUser(user: components['schemas']['UserSummaryResponse']): SearchUser {
	return requireValid(
		isSearchUser,
		{ id: user.id, name: user.name, followersCount: parseCount(user.followersCount) },
		'user'
	);
}
