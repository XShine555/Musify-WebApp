import { describe, expect, it } from 'vitest';

import { resolveQueueMove } from '#lib/data/queue';

const ENTRY_IDS = ['a', 'b', 'c'];

describe('resolveQueueMove', () => {
	it('places the entry before or after the row under the pointer', () => {
		expect(resolveQueueMove(ENTRY_IDS, { entryId: 'c', overEntryId: 'a', isAfter: false })).toEqual(
			{ entryId: 'c', beforeEntryId: 'a' }
		);
		expect(resolveQueueMove(ENTRY_IDS, { entryId: 'a', overEntryId: 'b', isAfter: true })).toEqual({
			entryId: 'a',
			beforeEntryId: 'c'
		});
	});

	it('moves to the end when dropped after the last row', () => {
		expect(resolveQueueMove(ENTRY_IDS, { entryId: 'a', overEntryId: 'c', isAfter: true })).toEqual({
			entryId: 'a',
			beforeEntryId: null
		});
	});

	it('ignores drops that keep the order', () => {
		expect(
			resolveQueueMove(ENTRY_IDS, { entryId: 'b', overEntryId: 'b', isAfter: true })
		).toBeNull();
		expect(
			resolveQueueMove(ENTRY_IDS, { entryId: 'b', overEntryId: 'a', isAfter: true })
		).toBeNull();
		expect(
			resolveQueueMove(ENTRY_IDS, { entryId: 'b', overEntryId: 'c', isAfter: false })
		).toBeNull();
	});

	it('ignores entries that left the queue during the drag', () => {
		expect(
			resolveQueueMove(ENTRY_IDS, { entryId: 'gone', overEntryId: 'a', isAfter: false })
		).toBeNull();
	});
});
