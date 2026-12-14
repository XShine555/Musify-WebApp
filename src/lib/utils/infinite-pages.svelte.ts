import type { HasNextItemPage, ItemPage } from '#lib/types/pagination';

/** A page that reports its size, or one that only reports whether another page follows. */
type AnyItemPage<Item> = ItemPage<Item> | HasNextItemPage<Item>;

type InfinitePagesOptions<Item> = {
	/** The first page from `load`; when it changes (new filters), the list starts again. */
	readFirstPage: () => AnyItemPage<Item>;
	fetchPage: (pageNumber: number, signal: AbortSignal) => Promise<AnyItemPage<Item>>;
	readKey: (item: Item) => string;
};

/**
 * Items of a paged API shown as one growing list: the first page comes from `load` and each
 * later page is appended when the reader reaches the end. Create it while a component
 * initializes.
 */
export class InfinitePages<Item> {
	items = $state.raw<Item[]>([]);
	hasMore = $state(false);
	isLoading = $state(false);
	hasError = $state(false);
	totalItemCount = $state(0);
	#lastPageNumber = 1;
	#request: AbortController | null = null;
	#options: InfinitePagesOptions<Item>;

	constructor(options: InfinitePagesOptions<Item>) {
		this.#options = options;

		// Effects do not run during server rendering, so the first page is shown right away;
		// otherwise the server HTML would render the empty state until hydration.
		this.#showFirstPage(options.readFirstPage());

		$effect.pre(() => {
			const firstPage = options.readFirstPage();

			this.#request?.abort();
			this.#request = null;
			this.#showFirstPage(firstPage);
		});

		$effect(() => () => this.#request?.abort());
	}

	#showFirstPage(firstPage: AnyItemPage<Item>): void {
		this.items = firstPage.items;
		this.#lastPageNumber = firstPage.pageNumber;
		this.hasMore = hasPageAfter(firstPage);
		this.totalItemCount = firstPage.totalItemCount;
		this.isLoading = false;
		this.hasError = false;
	}

	async loadMore(): Promise<void> {
		if (this.isLoading || !this.hasMore) {
			return;
		}

		const request = new AbortController();

		this.#request = request;
		this.isLoading = true;
		this.hasError = false;

		try {
			const page = await this.#options.fetchPage(this.#lastPageNumber + 1, request.signal);

			if (request.signal.aborted) {
				return;
			}

			// Items created since the first page shift later pages; skip ones already shown.
			const shownKeys = new Set(this.items.map(this.#options.readKey));

			this.items = [
				...this.items,
				...page.items.filter((item) => !shownKeys.has(this.#options.readKey(item)))
			];
			this.#lastPageNumber = page.pageNumber;
			this.hasMore = hasPageAfter(page) && page.items.length > 0;
			this.totalItemCount = page.totalItemCount;
		} catch (cause) {
			if (!request.signal.aborted) {
				this.hasError = true;
				console.warn('The next page could not be loaded.', cause);
			}
		} finally {
			if (this.#request === request) {
				this.#request = null;
				this.isLoading = false;
			}
		}
	}

	retry(): Promise<void> {
		return this.loadMore();
	}

	/** Shows a changed item in place of the one with the same key. */
	replaceItem(changed: Item): void {
		const key = this.#options.readKey(changed);

		this.items = this.items.map((item) => (this.#options.readKey(item) === key ? changed : item));
	}

	removeItem(key: string): void {
		const remaining = this.items.filter((item) => this.#options.readKey(item) !== key);

		if (remaining.length < this.items.length) {
			this.items = remaining;
			this.totalItemCount = Math.max(0, this.totalItemCount - 1);
		}
	}
}

function hasPageAfter(page: AnyItemPage<unknown>): boolean {
	if ('hasNextPage' in page) {
		return page.hasNextPage;
	}

	return page.pageNumber * page.pageSize < page.totalItemCount;
}

/** Validates an item page returned by one of this app's API routes. */
export function parseItemPage<Item>(
	value: unknown,
	isItem: (item: unknown) => item is Item
): ItemPage<Item> {
	if (
		typeof value !== 'object' ||
		value === null ||
		!('items' in value) ||
		!Array.isArray(value.items) ||
		!value.items.every(isItem) ||
		!('pageNumber' in value) ||
		!isCount(value.pageNumber) ||
		value.pageNumber < 1 ||
		!('pageSize' in value) ||
		!isCount(value.pageSize) ||
		value.pageSize < 1 ||
		!('totalItemCount' in value) ||
		!isCount(value.totalItemCount)
	) {
		throw new Error('Invalid page response.');
	}

	return {
		items: value.items,
		pageNumber: value.pageNumber,
		pageSize: value.pageSize,
		totalItemCount: value.totalItemCount
	};
}

function isCount(value: unknown): value is number {
	return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

/** Fetches the given page of the list at `url`, keeping the list's current filters. */
export async function fetchItemPage<Item>(options: {
	url: { href: string };
	endpoint: string;
	pageNumber: number;
	signal: AbortSignal;
	isItem: (item: unknown) => item is Item;
}): Promise<ItemPage<Item>> {
	const parameters = new URL(options.url.href).searchParams;

	parameters.set('page', String(options.pageNumber));

	const response = await fetch(`${options.endpoint}?${parameters}`, {
		cache: 'no-store',
		signal: options.signal
	});

	if (!response.ok) {
		throw new Error(`The page could not be loaded (${response.status}).`);
	}

	return parseItemPage(await response.json(), options.isItem);
}
