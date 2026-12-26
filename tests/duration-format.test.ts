import { describe, expect, it } from 'vitest';

import { formatCollectionDuration, formatTrackDuration } from '#lib/data/tracks';

describe('Duration formatting', () => {
	it.each([
		[0, '0:00'],
		[59.9, '0:59'],
		[60, '1:00'],
		[3599, '59:59'],
		[3600, '60:00'],
		[-5, '0:00'],
		[Number.NaN, '0:00'],
		[Number.POSITIVE_INFINITY, '0:00']
	])('formats %s seconds as a clock reading', (seconds, expected) => {
		expect(formatTrackDuration(seconds)).toBe(expected);
	});

	it('writes a collection length out in minutes and seconds', () => {
		expect(formatCollectionDuration(185)).toBe('3 min 05 s');
		expect(formatCollectionDuration(0)).toBe('0 min 00 s');
		expect(formatCollectionDuration(Number.NaN)).toBe('0 min 00 s');
	});
});
