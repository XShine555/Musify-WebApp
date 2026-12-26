import { flushSync } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';

const app = vi.hoisted(() => ({
	page: { data: {} as Record<string, unknown>, url: new URL('https://musify.example/albums') },
	invalidate: vi.fn(async (_dependency: string) => {})
}));

vi.mock('$app/navigation', () => ({ invalidate: app.invalidate }));
vi.mock('$app/state', () => ({ page: app.page }));

const { refreshData, Streamed } = await import('#lib/utils/streamed.svelte.ts');

type Source = string | Promise<string>;

const cleanups: (() => void)[] = [];

function mountStreamed(options: { source: Source; key?: string }) {
	let source = $state.raw(options.source);
	let key = $state(options.key ?? 'page');
	const mounted: { streamed?: InstanceType<typeof Streamed<Source>> } = {};
	const unmount = $effect.root(() => {
		mounted.streamed = new Streamed<Source>(
			() => source,
			() => key
		);
	});

	cleanups.push(unmount);
	flushSync();

	if (!mounted.streamed) {
		throw new Error('The streamed data was not mounted.');
	}

	return {
		streamed: mounted.streamed,
		load(next: { source: Source; key?: string }) {
			source = next.source;
			key = next.key ?? key;
			flushSync();
		}
	};
}

afterEach(() => {
	cleanups.splice(0).forEach((unmount) => unmount());
	app.invalidate.mockReset();
	app.page.data = {};
});

describe('Streamed', () => {
	it('shows ready data right away and streamed data once it arrives', async () => {
		expect(mountStreamed({ source: 'ready' }).streamed).toMatchObject({
			value: 'ready',
			isPending: false
		});

		const { promise, resolve } = Promise.withResolvers<string>();
		const { streamed } = mountStreamed({ source: promise });
		expect(streamed.isPending).toBe(true);

		resolve('arrived');
		await promise;

		expect(streamed).toMatchObject({ value: 'arrived', isPending: false });
	});

	it('keeps the value while the same page reloads, but not on a different page', async () => {
		const { streamed, load } = mountStreamed({ source: 'first' });

		const reload = Promise.withResolvers<string>();
		load({ source: reload.promise });
		expect(streamed).toMatchObject({ value: 'first', isPending: false });
		reload.resolve('second');
		await reload.promise;
		expect(streamed.value).toBe('second');

		load({ source: new Promise(() => {}), key: 'other-page' });
		expect(streamed).toMatchObject({ value: undefined, isPending: true });
	});

	it('ignores the answer and the failure of data it no longer shows', async () => {
		const answered = Promise.withResolvers<string>();
		const failed = Promise.withResolvers<string>();
		const { streamed, load } = mountStreamed({ source: answered.promise });
		load({ source: failed.promise });
		load({ source: 'current' });

		answered.resolve('stale');
		failed.reject(new Error('Stale failure.'));
		await Promise.allSettled([answered.promise, failed.promise]);

		expect(streamed).toMatchObject({ value: 'current', errorMessage: '' });
	});

	it('explains a failure and clears it with the next data', async () => {
		const failure = Promise.reject(new Error('The album was not found.'));
		const { streamed, load } = mountStreamed({ source: failure });
		await Promise.allSettled([failure]);
		expect(streamed).toMatchObject({
			value: undefined,
			errorMessage: 'The album was not found.',
			isPending: false
		});

		const unexplained = Promise.reject({});
		load({ source: unexplained });
		await Promise.allSettled([unexplained]);
		expect(streamed.errorMessage).toBe('This content could not be loaded.');

		load({ source: 'recovered' });
		expect(streamed).toMatchObject({ value: 'recovered', errorMessage: '' });
	});
});

describe('refreshData', () => {
	it('reloads the dependency and waits for the streamed parts, even when one fails', async () => {
		const slow = Promise.withResolvers<string>();
		app.invalidate.mockImplementation(async () => {
			app.page.data = {
				user: 'Ana',
				albums: slow.promise,
				songs: Promise.reject(new Error('No.'))
			};
		});
		let isRefreshed = false;
		const refresh = refreshData('app:albums').then(() => {
			isRefreshed = true;
		});

		await vi.waitFor(() => expect(app.invalidate).toHaveBeenCalledWith('app:albums'));
		await Promise.resolve();
		expect(isRefreshed).toBe(false);

		slow.resolve('albums');
		await refresh;
		expect(isRefreshed).toBe(true);
	});
});
