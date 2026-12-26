import { flushSync } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { ItemPage } from '#lib/types/pagination';
import { InfinitePages } from '#lib/utils/infinite-pages.svelte.ts';

type Item = { id: string; name: string };
type PageRequest = {
	pageNumber: number;
	signal: AbortSignal;
	resolve: (page: ItemPage<Item>) => void;
	reject: (cause: Error) => void;
};

const cleanups: (() => void)[] = [];

function createPage(
	pageNumber: number,
	ids: readonly string[],
	totalItemCount = 6
): ItemPage<Item> {
	return {
		items: ids.map((id) => ({ id, name: `Item ${id}` })),
		pageNumber,
		pageSize: 2,
		totalItemCount
	};
}

/** Mounts a list whose requests wait until the test answers them. */
function mountList(initialPage: ItemPage<Item>) {
	let firstPage = $state.raw(initialPage);
	const requests: PageRequest[] = [];
	const mounted: { list?: InfinitePages<Item> } = {};
	const unmount = $effect.root(() => {
		mounted.list = new InfinitePages<Item>({
			readFirstPage: () => firstPage,
			fetchPage: (pageNumber, signal) =>
				new Promise((resolve, reject) => {
					requests.push({ pageNumber, signal, resolve, reject });
				}),
			readKey: (item) => item.id
		});
	});

	cleanups.push(unmount);
	flushSync();

	if (!mounted.list) {
		throw new Error('The list was not mounted.');
	}

	const { list } = mounted;

	return {
		list,
		requests,
		unmount,
		readIds: () => list.items.map((item) => item.id),
		showFirstPage(page: ItemPage<Item>) {
			firstPage = page;
			flushSync();
		}
	};
}

afterEach(() => {
	cleanups.splice(0).forEach((unmount) => unmount());
	vi.restoreAllMocks();
});

describe('InfinitePages', () => {
	it('appends each later page without repeating items already shown', async () => {
		const { list, requests, readIds } = mountList(createPage(1, ['a', 'b']));

		const loading = list.loadMore();
		expect(list.isLoading).toBe(true);
		requests[0].resolve(createPage(2, ['b', 'c']));
		await loading;

		expect(readIds()).toEqual(['a', 'b', 'c']);
		expect(list).toMatchObject({ hasMore: true, isLoading: false, hasError: false });

		const loadingLast = list.loadMore();
		requests[1].resolve(createPage(3, ['d', 'e']));
		await loadingLast;

		expect(requests.map((request) => request.pageNumber)).toEqual([2, 3]);
		expect(readIds()).toEqual(['a', 'b', 'c', 'd', 'e']);
		expect(list.hasMore).toBe(false);
	});

	it('asks for one page at a time and for none after the last', async () => {
		const { list, requests } = mountList(createPage(1, ['a', 'b'], 4));

		const loading = list.loadMore();
		await list.loadMore();
		expect(requests).toHaveLength(1);

		requests[0].resolve(createPage(2, ['c', 'd'], 4));
		await loading;
		await list.loadMore();

		expect(requests).toHaveLength(1);
	});

	it('keeps the items after a failure and retries the same page', async () => {
		vi.spyOn(console, 'warn').mockImplementation(() => {});
		const { list, requests, readIds } = mountList(createPage(1, ['a', 'b']));

		const loading = list.loadMore();
		requests[0].reject(new Error('Unavailable'));
		await loading;

		expect(list).toMatchObject({ hasError: true, isLoading: false, hasMore: true });
		expect(readIds()).toEqual(['a', 'b']);

		const retrying = list.retry();
		expect(list.hasError).toBe(false);
		requests[1].resolve(createPage(2, ['c', 'd']));
		await retrying;

		expect(requests.map((request) => request.pageNumber)).toEqual([2, 2]);
		expect(readIds()).toEqual(['a', 'b', 'c', 'd']);
	});

	it('drops the page on its way when the filters change', async () => {
		const { list, requests, readIds, showFirstPage } = mountList(createPage(1, ['a', 'b']));

		const loadingOld = list.loadMore();
		showFirstPage(createPage(1, ['x', 'y']));

		expect(requests[0].signal.aborted).toBe(true);
		expect(readIds()).toEqual(['x', 'y']);
		expect(list.isLoading).toBe(false);

		const loadingNew = list.loadMore();
		requests[0].resolve(createPage(2, ['c', 'd']));
		await loadingOld;

		expect(readIds()).toEqual(['x', 'y']);
		expect(list.isLoading).toBe(true);

		requests[1].resolve(createPage(2, ['z']));
		await loadingNew;

		expect(readIds()).toEqual(['x', 'y', 'z']);
	});

	it('does not report the failure of a page it no longer needs', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		const { list, requests, showFirstPage } = mountList(createPage(1, ['a', 'b']));

		const loading = list.loadMore();
		showFirstPage(createPage(1, ['x', 'y']));
		requests[0].reject(new Error('Aborted'));
		await loading;

		expect(list.hasError).toBe(false);
		expect(warn).not.toHaveBeenCalled();
	});

	it('takes out and replaces items by key, and counts only the ones it had', () => {
		const { list, readIds } = mountList(createPage(1, ['a', 'b']));

		list.removeItem('a');
		list.removeItem('missing');
		list.replaceItem({ id: 'b', name: 'Renamed' });
		list.replaceItem({ id: 'missing', name: 'Nobody' });

		expect(readIds()).toEqual(['b']);
		expect(list.items[0].name).toBe('Renamed');
		expect(list.totalItemCount).toBe(5);
	});

	it('cancels the page on its way when the view closes', () => {
		const { list, requests, unmount } = mountList(createPage(1, ['a', 'b']));

		void list.loadMore();
		unmount();

		expect(requests[0].signal.aborted).toBe(true);
	});
});
