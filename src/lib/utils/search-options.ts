const NO_MATCH_OPTION_VALUE = 'search-no-match';

export type SearchableOption = {
	value: string;
	label: string;
	disabled?: boolean;
};

/**
 * Keeps the options whose label contains the search text, ignoring case. When none match, a
 * single disabled option carries the empty message so the open menu still explains itself.
 */
export function searchOptions<Option extends SearchableOption>(
	options: readonly Option[],
	search: { text: string; emptyMessage: string }
): (Option | SearchableOption)[] {
	const normalizedText = search.text.trim().toLowerCase();
	const matches = options.filter((option) => option.label.toLowerCase().includes(normalizedText));

	if (!matches.length) {
		return [{ value: NO_MATCH_OPTION_VALUE, label: search.emptyMessage, disabled: true }];
	}

	return matches;
}
