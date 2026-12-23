import { error } from '@sveltejs/kit';

import { isNonnegativeInteger, isRecord } from '#lib/data/guards';
import type { ItemPage } from '#lib/types/pagination';

const MAX_API_PAGE_NUMBER = 2147483647;

type ApiPage<Item> = {
	items: Item[];
	pageNumber: number | string;
	pageSize: number | string;
	totalItemCount: number | string;
};

export function isApiPageNumber(value: number): boolean {
	return Number.isSafeInteger(value) && value >= 1 && value <= MAX_API_PAGE_NUMBER;
}

export function readPageNumber(url: URL): number {
	const pageValue = url.searchParams.get('page') ?? '1';
	const pageNumber = Number(pageValue);

	if (!/^\d+$/.test(pageValue) || !isApiPageNumber(pageNumber)) {
		error(400, 'Invalid page number.');
	}

	return pageNumber;
}

/** Reads the first of the given search parameters that is present, trimmed. */
export function readSearchText(
	url: URL,
	options: { parameterNames?: readonly string[] } = {}
): string {
	const { parameterNames = ['q'] } = options;
	const value = parameterNames
		.map((name) => url.searchParams.get(name))
		.find((candidate) => candidate !== null);

	return (value ?? '').trim();
}

type SearchPage<Item> = {
	items: Item[];
	totalItemCount: number;
	hasNextPage: boolean;
};

/** Checks the pagination of a search response against the page that was requested. */
export function readSearchPage<Item>(
	result: { items: Item[] },
	options: { pageNumber: number; message: string }
): SearchPage<Item> {
	if (!isSearchPageInfo(result, options.pageNumber)) {
		error(502, options.message);
	}

	return {
		items: result.items,
		totalItemCount: Number(result.totalItemCount),
		hasNextPage: result.hasNextPage
	};
}

function isSearchPageInfo(
	result: unknown,
	pageNumber: number
): result is { totalItemCount: number | string; hasNextPage: boolean } {
	return (
		isRecord(result) &&
		Array.isArray(result.items) &&
		isNonnegativeInteger(result.pageNumber) &&
		Number(result.pageNumber) === pageNumber &&
		isNonnegativeInteger(result.totalItemCount) &&
		Number(result.totalItemCount) >= result.items.length &&
		typeof result.hasNextPage === 'boolean' &&
		typeof result.hasPreviousPage === 'boolean' &&
		(!result.hasNextPage || result.items.length > 0)
	);
}

/**
 * Converts the items of an API list. An item the API sent broken is left out and logged, so it
 * does not take the whole page down; a list with no valid item at all is a failure.
 */
export function convertItems<Item, Result>(
	items: readonly Item[],
	convert: (item: Item) => Result
): Result[] {
	const results: Result[] = [];
	let failure: unknown;

	for (const item of items) {
		try {
			results.push(convert(item));
		} catch (cause) {
			failure = cause;
		}
	}

	if (!results.length && items.length) {
		throw failure;
	}

	if (results.length < items.length) {
		console.warn(
			`Left out ${items.length - results.length} of ${items.length} API items.`,
			failure
		);
	}

	return results;
}

export function toItemPage<Item, Result>(
	page: ApiPage<Item>,
	transform: (item: Item) => Result
): ItemPage<Result> {
	const pageNumber = Number(page?.pageNumber);
	const pageSize = Number(page?.pageSize);
	const totalItemCount = Number(page?.totalItemCount);

	if (
		!Array.isArray(page?.items) ||
		!Number.isSafeInteger(pageNumber) ||
		!Number.isSafeInteger(pageSize) ||
		!Number.isSafeInteger(totalItemCount) ||
		pageNumber < 1 ||
		pageSize < 1 ||
		totalItemCount < 0
	) {
		error(502, 'Musify returned invalid pagination.');
	}

	return { items: convertItems(page.items, transform), pageNumber, pageSize, totalItemCount };
}

// Pages an in-memory list the same way the API pages its results, for illustrative fixtures.
export function sliceItemPage<Item>(
	items: readonly Item[],
	options: { pageNumber: number; pageSize: number }
): ItemPage<Item> {
	const start = (options.pageNumber - 1) * options.pageSize;

	return {
		items: items.slice(start, start + options.pageSize),
		pageNumber: options.pageNumber,
		pageSize: options.pageSize,
		totalItemCount: items.length
	};
}
