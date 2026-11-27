import { describe, expect, it } from 'vitest';

import { searchOptions } from '#lib/utils/search-options.ts';

describe('dropdown option search', () => {
	const options = [
		{ value: 'Pop', label: 'Pop' },
		{ value: 'KPop', label: 'K-Pop', disabled: true },
		{ value: 'Rock', label: 'Rock' }
	];

	it('keeps the options whose label contains the text, ignoring case and spaces', () => {
		expect(searchOptions(options, { text: '  POP ', emptyMessage: 'None' })).toEqual([
			options[0],
			options[1]
		]);
	});

	it('keeps every option for an empty search', () => {
		expect(searchOptions(options, { text: '', emptyMessage: 'None' })).toEqual(options);
	});

	it('explains an empty result with one disabled option', () => {
		const result = searchOptions(options, { text: 'jazz', emptyMessage: 'No genres match' });

		expect(result).toHaveLength(1);
		expect(result[0]).toMatchObject({ label: 'No genres match', disabled: true });
	});
});
