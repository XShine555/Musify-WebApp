// Leaves time to finish a word before asking the server.
const SEARCH_DELAY_MS = 300;

type RemoteSearchOptions<Item> = {
	/** Whether someone is looking at the results, such as an open menu. */
	isActive: () => boolean;
	readText: () => string;
	search: (text: string, signal: AbortSignal) => Promise<Item[]>;
};

/**
 * Results of a server search that follow a text field. Nothing is requested until the search is
 * active; the items of the last answer stay available while a new one loads. Create it while a
 * component initializes.
 */
export class RemoteSearch<Item> {
	items = $state.raw<Item[]>([]);
	status = $state<'loading' | 'ready' | 'failed'>('loading');

	constructor(options: RemoteSearchOptions<Item>) {
		$effect(() => {
			if (!options.isActive()) {
				return;
			}

			const text = options.readText().trim();
			const request = new AbortController();

			this.status = 'loading';
			const timer = setTimeout(
				() => {
					void options.search(text, request.signal).then(
						(items) => {
							if (!request.signal.aborted) {
								this.items = items;
								this.status = 'ready';
							}
						},
						() => {
							if (!request.signal.aborted) {
								this.status = 'failed';
							}
						}
					);
				},
				text ? SEARCH_DELAY_MS : 0
			);

			return () => {
				clearTimeout(timer);
				request.abort();
			};
		});
	}
}
