import { error } from '@sveltejs/kit';

import type { ItemPage } from '#lib/types/pagination';

const MAX_API_PAGE_NUMBER = 2147483647;

type ApiPage<Item> = {
	items: Item[];
	pageNumber: number | string;
	pageSize: number | string;
	totalItemCount: number | string;
};

export function readPageNumber(url: URL): number {
	const pageValue = url.searchParams.get('page') ?? '1';
	const pageNumber = Number(pageValue);

	if (
		!/^\d+$/.test(pageValue) ||
		!Number.isSafeInteger(pageNumber) ||
		pageNumber < 1 ||
		pageNumber > MAX_API_PAGE_NUMBER
	) {
		error(400, 'Invalid page number.');
	}

	return pageNumber;
}

export function readSearchText(url: URL): string {
	return (url.searchParams.get('q') ?? '').trim();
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

	return { items: page.items.map(transform), pageNumber, pageSize, totalItemCount };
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
