import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { debounce } from '#lib/utils/debounce';

describe('debounce', () => {
	beforeEach(() => vi.useFakeTimers());
	afterEach(() => vi.useRealTimers());

	it('runs once with the last arguments after the quiet period', () => {
		const callback = vi.fn();
		const debounced = debounce(callback, 300);

		debounced('a');
		vi.advanceTimersByTime(200);
		debounced('b');
		vi.advanceTimersByTime(299);
		expect(callback).not.toHaveBeenCalled();
		vi.advanceTimersByTime(1);
		expect(callback).toHaveBeenCalledExactlyOnceWith('b');
	});

	it('drops the waiting call when cancelled', () => {
		const callback = vi.fn();
		const debounced = debounce(callback, 300);

		debounced('a');
		debounced.cancel();
		vi.advanceTimersByTime(1000);
		expect(callback).not.toHaveBeenCalled();
	});
});
