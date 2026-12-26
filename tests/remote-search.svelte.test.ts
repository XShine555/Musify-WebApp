import { flushSync } from 'svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { RemoteSearch } from '#lib/utils/remote-search.svelte.ts';

type SearchRequest = {
	text: string;
	signal: AbortSignal;
	resolve: (items: string[]) => void;
	reject: (cause: Error) => void;
};

const cleanups: (() => void)[] = [];

/** Mounts a search whose requests wait until the test answers them. */
function mountSearch(options: { text: string; isActive: boolean }) {
	const field = $state({ ...options });
	const requests: SearchRequest[] = [];
	const mounted: { search?: RemoteSearch<string> } = {};
	const unmount = $effect.root(() => {
		mounted.search = new RemoteSearch<string>({
			isActive: () => field.isActive,
			readText: () => field.text,
			search: (text, signal) =>
				new Promise((resolve, reject) => {
					requests.push({ text, signal, resolve, reject });
				})
		});
	});

	cleanups.push(unmount);
	flushSync();

	if (!mounted.search) {
		throw new Error('The search was not mounted.');
	}

	return { field, requests, search: mounted.search };
}

/** Applies the change of the field and lets its delay pass. */
async function passDelay(milliseconds = 300) {
	flushSync();
	await vi.advanceTimersByTimeAsync(milliseconds);
}

beforeEach(() => {
	vi.useFakeTimers();
});

afterEach(() => {
	cleanups.splice(0).forEach((unmount) => unmount());
	vi.useRealTimers();
});

describe('RemoteSearch', () => {
	it('requests nothing until it is active, and then without delay for an empty text', async () => {
		const { field, requests, search } = mountSearch({ text: '', isActive: false });
		await passDelay();
		expect(requests).toEqual([]);

		field.isActive = true;
		await passDelay(0);
		expect(requests.map((request) => request.text)).toEqual(['']);

		requests[0].resolve(['Ana']);
		await passDelay(0);
		expect(search).toMatchObject({ status: 'ready', items: ['Ana'] });
	});

	it('waits until typing stops and searches only the last text, trimmed', async () => {
		const { field, requests } = mountSearch({ text: 'a', isActive: true });
		await passDelay(299);
		field.text = ' an ';
		await passDelay(299);
		expect(requests).toEqual([]);

		await passDelay(1);
		expect(requests.map((request) => request.text)).toEqual(['an']);
	});

	it('cancels the previous search and ignores its late answer or failure', async () => {
		const { field, requests, search } = mountSearch({ text: 'an', isActive: true });
		await passDelay();
		field.text = 'be';
		await passDelay();
		field.text = 'ce';
		await passDelay();

		expect(requests.map((request) => request.signal.aborted)).toEqual([true, true, false]);
		requests[2].resolve(['Cecilia']);
		await passDelay(0);
		requests[0].resolve(['Ana']);
		requests[1].reject(new Error('Aborted'));
		await passDelay(0);

		expect(search).toMatchObject({ status: 'ready', items: ['Cecilia'] });
	});

	it('keeps the last items while it loads and after a failure', async () => {
		const { field, requests, search } = mountSearch({ text: 'an', isActive: true });
		await passDelay();
		requests[0].resolve(['Ana']);
		await passDelay(0);

		field.text = 'be';
		await passDelay();
		expect(search).toMatchObject({ status: 'loading', items: ['Ana'] });

		requests[1].reject(new Error('Unavailable'));
		await passDelay(0);
		expect(search).toMatchObject({ status: 'failed', items: ['Ana'] });
	});

	it('cancels the search when it stops being active', async () => {
		const { field, requests } = mountSearch({ text: 'an', isActive: true });
		await passDelay();

		field.isActive = false;
		flushSync();

		expect(requests[0].signal.aborted).toBe(true);
	});
});
