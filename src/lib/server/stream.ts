/**
 * Marks data that a `load` returns unawaited, so the page is sent right away and the data
 * follows. The empty handler stops a failure that happens before SvelteKit listens from
 * crashing the server; the page still receives the rejection.
 */
export function streamData<T>(data: Promise<T>): Promise<T> {
	data.catch(() => {});

	return data;
}
