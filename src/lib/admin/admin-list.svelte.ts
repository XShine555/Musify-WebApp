import { page } from '$app/state';

import { createPlaceholderPage } from '#lib/data/placeholders';
import type { ItemPage } from '#lib/types/pagination';
import { fetchItemPage, InfinitePages } from '#lib/utils/infinite-pages.svelte.ts';
import { showSearchParams } from '#lib/utils/search-params';
import { Streamed } from '#lib/utils/streamed.svelte.ts';
import { UrlSearchText } from '#lib/utils/url-search-text.svelte.ts';

const LOADING_PLACEHOLDER_COUNT = 2;

type PageChanges = Record<string, string | readonly string[]>;

/**
 * The scaffolding of an administration list page: the search text kept in the URL, the first
 * page streamed from `load`, and the later pages appended as the reader scrolls. Create it
 * while a component initializes.
 */
export class AdminList<Item> {
	readonly search: UrlSearchText;
	readonly firstPage: Streamed<ItemPage<Item> | PromiseLike<ItemPage<Item>>>;
	readonly pages: InfinitePages<Item>;
	#placeholderItems: Item[];

	constructor(options: {
		readSearch: () => string;
		readFirstPage: () => ItemPage<Item> | PromiseLike<ItemPage<Item>>;
		/** Shown while the first page is on the way and as rows below the list while more load. */
		placeholderItems: Item[];
		endpoint: string;
		isItem: (item: unknown) => item is Item;
		readKey: (item: Item) => string;
	}) {
		this.#placeholderItems = options.placeholderItems;
		this.search = new UrlSearchText({
			readSearch: options.readSearch,
			submit: (text) => this.showPage({ q: text }, { replace: true })
		});
		this.firstPage = new Streamed(options.readFirstPage);
		this.pages = new InfinitePages({
			readFirstPage: () =>
				this.firstPage.value ??
				createPlaceholderPage(this.firstPage.errorMessage ? [] : options.placeholderItems),
			fetchPage: (pageNumber, signal) =>
				fetchItemPage({
					url: page.url,
					endpoint: options.endpoint,
					pageNumber,
					signal,
					isItem: options.isItem
				}),
			readKey: options.readKey
		});
	}

	/** The loaded items, followed by placeholder rows while the next page loads. */
	get rows(): Item[] {
		return this.pages.isLoading
			? [...this.pages.items, ...this.#placeholderItems.slice(0, LOADING_PLACEHOLDER_COUNT)]
			: this.pages.items;
	}

	showPage(changes: PageChanges, options: { replace: boolean } = { replace: false }): void {
		void showSearchParams(page.url, changes, options);
	}

	/** A changed filter replaces the history entry instead of adding one. */
	showFilteredPage(changes: PageChanges): void {
		this.showPage(changes, { replace: true });
	}
}
