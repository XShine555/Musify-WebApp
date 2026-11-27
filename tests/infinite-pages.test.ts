import { afterEach, describe, expect, it, vi } from 'vitest';

import { isAdminUser } from '#lib/data/admin';
import { fetchItemPage, parseItemPage } from '#lib/utils/infinite-pages.svelte.ts';

const user = { id: '7', name: 'Ana', account: '7', role: 'listener' };

describe('parseItemPage', () => {
	it('accepts a page whose items all pass the item check', () => {
		expect(
			parseItemPage({ items: [user], pageNumber: 2, pageSize: 25, totalItemCount: 26 }, isAdminUser)
		).toEqual({ items: [user], pageNumber: 2, pageSize: 25, totalItemCount: 26 });
	});

	it.each([
		{ items: [{ ...user, role: 'owner' }], pageNumber: 1, pageSize: 25, totalItemCount: 1 },
		{ items: [user], pageNumber: 0, pageSize: 25, totalItemCount: 1 },
		{ items: [user], pageNumber: 1, pageSize: 0, totalItemCount: 1 },
		{ items: [user], pageNumber: 1, pageSize: 25 },
		{ items: 'users', pageNumber: 1, pageSize: 25, totalItemCount: 1 },
		null
	])('rejects the invalid page %j', (value) => {
		expect(() => parseItemPage(value, isAdminUser)).toThrow('Invalid page response.');
	});
});

describe('fetchItemPage', () => {
	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it('keeps the list filters and asks for the requested page', async () => {
		const fetchMock = vi.fn(async () =>
			Response.json({ items: [user], pageNumber: 3, pageSize: 25, totalItemCount: 60 })
		);
		vi.stubGlobal('fetch', fetchMock);

		const page = await fetchItemPage({
			url: { href: 'https://musify.example/admin/users?q=an&page=1&theme=light' },
			endpoint: '/api/admin/users',
			pageNumber: 3,
			signal: new AbortController().signal,
			isItem: isAdminUser
		});

		expect(fetchMock).toHaveBeenCalledWith('/api/admin/users?q=an&page=3&theme=light', {
			cache: 'no-store',
			signal: expect.any(AbortSignal)
		});
		expect(page.pageNumber).toBe(3);
	});

	it('reports a failed response instead of returning an empty page', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn(async () => Response.json({}, { status: 502 }))
		);

		await expect(
			fetchItemPage({
				url: { href: 'https://musify.example/admin/users' },
				endpoint: '/api/admin/users',
				pageNumber: 2,
				signal: new AbortController().signal,
				isItem: isAdminUser
			})
		).rejects.toThrow('(502)');
	});
});
