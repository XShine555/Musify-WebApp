const SEARCH_DELAY_MS = 300;

/**
 * Search field text kept in the URL. Typing submits after a short pause, and searches that
 * arrive from the URL (such as back navigation) replace the text without overwriting what was
 * typed while the previous search loads. Create it while a component initializes.
 */
export class UrlSearchText {
	text = $state('');
	#requestedSearch: string | null = null;

	constructor(options: { readSearch: () => string; submit: (search: string) => void }) {
		$effect.pre(() => {
			const search = options.readSearch();

			if (search !== this.#requestedSearch) {
				this.#requestedSearch = search;
				this.text = search;
			}
		});

		$effect(() => {
			const search = this.text.trim();

			if (search === this.#requestedSearch) {
				return;
			}

			const timer = setTimeout(() => {
				this.#requestedSearch = search;
				options.submit(search);
			}, SEARCH_DELAY_MS);

			return () => clearTimeout(timer);
		});
	}
}
