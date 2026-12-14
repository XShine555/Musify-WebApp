import { untrack } from 'svelte';
import { invalidate } from '$app/navigation';
import { page } from '$app/state';

const UNKNOWN_FAILURE_MESSAGE = 'This content could not be loaded.';

/**
 * Data from `load` that is either ready or still streaming. A reload of the same page keeps
 * the value on screen until the new one arrives; a different page starts pending again.
 * Create it while a component initializes.
 */
export class Streamed<Source> {
	value = $state.raw<Awaited<Source> | undefined>();
	errorMessage = $state('');
	#key: string;

	constructor(read: () => Source, readKey: () => string = readPageKey) {
		this.#key = readKey();

		// Effects do not run during server rendering, so ready data is shown right away.
		const initial = read();
		if (!isPromiseLike(initial)) {
			this.value = initial as Awaited<Source>;
		}

		$effect.pre(() => {
			const source = read();
			const key = readKey();
			let isCurrent = true;

			untrack(() => {
				if (key !== this.#key) {
					this.#key = key;
					this.value = undefined;
				}

				this.errorMessage = '';
			});

			if (!isPromiseLike(source)) {
				this.value = source as Awaited<Source>;

				return;
			}

			source.then(
				(value) => {
					if (isCurrent) {
						this.value = value as Awaited<Source>;
					}
				},
				(failure: unknown) => {
					if (isCurrent) {
						this.value = undefined;
						this.errorMessage = describeFailure(failure);
					}
				}
			);

			return () => {
				isCurrent = false;
			};
		});
	}

	get isPending(): boolean {
		return this.value === undefined && !this.errorMessage;
	}
}

/** Reloads the data of a dependency and waits until its streamed parts have arrived. */
export async function refreshData(dependency: `${string}:${string}`): Promise<void> {
	await invalidate(dependency);
	await waitForPageData();
}

/** Failures are left to the `Streamed` that shows them. */
export async function waitForPageData(): Promise<void> {
	await Promise.allSettled(Object.values(page.data).filter(isPromiseLike));
}

function readPageKey(): string {
	return page.url.pathname + page.url.search;
}

function isPromiseLike(value: unknown): value is PromiseLike<unknown> {
	return (
		typeof value === 'object' &&
		value !== null &&
		'then' in value &&
		typeof value.then === 'function'
	);
}

function describeFailure(failure: unknown): string {
	if (
		typeof failure === 'object' &&
		failure !== null &&
		'message' in failure &&
		typeof failure.message === 'string' &&
		failure.message
	) {
		return failure.message;
	}

	return UNKNOWN_FAILURE_MESSAGE;
}
