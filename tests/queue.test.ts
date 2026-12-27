import { describe, expect, it } from 'vitest';

import { describeQueueContext, groupUpcomingEntries, resolveQueueMove } from '#lib/data/queue';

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

describe('groupUpcomingEntries', () => {
	const tracks = ['m', 'c1', 'c2', 'a'].map((id) => ({ id, title: id, artist: 'Artist' }));

	it('splits the upcoming songs by section and keeps their order', () => {
		const groups = groupUpcomingEntries({
			tracks,
			entryIds: ['1', '2', '3', '4'],
			sections: ['Manual', 'Context', 'Context', 'Autoplay']
		});

		expect(groups.manual.map((entry) => entry.entryId)).toEqual(['1']);
		expect(groups.context.map((entry) => entry.track.id)).toEqual(['c1', 'c2']);
		expect(groups.autoplay.map((entry) => entry.key)).toEqual(['4']);
	});

	it('shows songs without queue data as part of the context', () => {
		const groups = groupUpcomingEntries({ tracks, entryIds: [], sections: [] });

		expect(groups.context.map((entry) => entry.key)).toEqual(['0', '1', '2', '3']);
		expect(groups.context[0].entryId).toBeUndefined();
	});
});

describe('describeQueueContext', () => {
	it('names the source when it has a name and falls back to a neutral label', () => {
		expect(describeQueueContext({ type: 'Album', title: 'Blue' })).toBe('Next from: Blue');
		expect(describeQueueContext({ type: 'Favorites', title: null })).toBe('Next from: Favorites');
		expect(describeQueueContext({ type: 'Library', title: null })).toBe('Next from: Your library');
		expect(describeQueueContext({ type: 'Mix', title: 'Descubrimiento' })).toBe(
			'Next from: Your mix'
		);
		expect(describeQueueContext({ type: 'Playlist', title: null })).toBe('Next up');
		expect(describeQueueContext(null)).toBe('Next up');
	});
});
