import { describe, expect, it, vi } from 'vitest';

import { describeDevice } from '#lib/data/device-name';
import { isUuid } from '#lib/data/ids';
import { parsePlaybackDevices } from '#lib/data/playback';
import { DEVICE_ID_STORAGE_KEY, resolveDeviceId } from '#lib/player/device-identity';

const DEVICE_ID = '11111111-1111-4111-8111-111111111111';

describe('Device names from user agents', () => {
	it.each([
		[
			'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
			'Chrome - Windows'
		],
		[
			'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36 Edg/130.0.0.0',
			'Edge - Windows'
		],
		[
			'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36 OPR/115.0.0.0',
			'Opera - Windows'
		],
		['Mozilla/5.0 (X11; Linux x86_64; rv:132.0) Gecko/20100101 Firefox/132.0', 'Firefox - Linux'],
		[
			'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15',
			'Safari - macOS'
		],
		[
			'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/130.0.0.0 Mobile/15E148 Safari/604.1',
			'Chrome - iOS'
		],
		[
			'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36',
			'Chrome - Android'
		],
		['Mozilla/5.0 (Windows NT 10.0) Gecko/20100101 Unknown/1.0', 'Web browser - Windows'],
		['curl/8.0', 'Web browser']
	])('describes %s', (userAgent, expected) => {
		expect(describeDevice(userAgent)).toBe(expected);
	});

	it.each([null, undefined, ''])('falls back for a missing user agent (%s)', (userAgent) => {
		expect(describeDevice(userAgent)).toBe('Web browser');
	});

	it('never exceeds the backend name limit', () => {
		expect(describeDevice(`Chrome/1 ${'x'.repeat(500)}`).length).toBeLessThanOrEqual(100);
	});
});

describe('Device identity', () => {
	it('creates a UUID once and reuses it from the tab storage', () => {
		const values = new Map<string, string>();
		const storage = {
			getItem: (key: string) => values.get(key) ?? null,
			setItem: (key: string, value: string) => void values.set(key, value)
		};
		const createId = vi.fn(() => DEVICE_ID);

		const first = resolveDeviceId(storage, createId);
		const second = resolveDeviceId(storage, createId);

		expect(first).toBe(DEVICE_ID);
		expect(second).toBe(DEVICE_ID);
		expect(createId).toHaveBeenCalledOnce();
		expect(values.get(DEVICE_ID_STORAGE_KEY)).toBe(DEVICE_ID);
	});

	it('replaces a corrupted stored value', () => {
		const storage = { getItem: () => 'not-a-uuid', setItem: vi.fn() };

		expect(resolveDeviceId(storage, () => DEVICE_ID)).toBe(DEVICE_ID);
		expect(storage.setItem).toHaveBeenCalledWith(DEVICE_ID_STORAGE_KEY, DEVICE_ID);
	});

	it('falls back to an in-memory identity when storage throws or is missing', () => {
		const blocked = {
			getItem: () => {
				throw new Error('Storage is blocked.');
			},
			setItem: () => {
				throw new Error('Storage is blocked.');
			}
		};

		expect(resolveDeviceId(blocked, () => DEVICE_ID)).toBe(DEVICE_ID);
		expect(resolveDeviceId(null, () => DEVICE_ID)).toBe(DEVICE_ID);
	});

	it('keeps the identity when it cannot be persisted', () => {
		const readOnly = {
			getItem: () => null,
			setItem: () => {
				throw new Error('Quota exceeded.');
			}
		};

		expect(resolveDeviceId(readOnly, () => DEVICE_ID)).toBe(DEVICE_ID);
	});

	it('generates a distinct valid identity per call without storage', () => {
		const first = resolveDeviceId(null);
		const second = resolveDeviceId(null);

		expect(isUuid(first)).toBe(true);
		expect(first).not.toBe(second);
	});
});

describe('Playback device contract', () => {
	it('accepts the API device list', () => {
		const devices = [{ id: DEVICE_ID, name: 'Chrome - Windows', type: 'Web', isActive: true }];

		expect(parsePlaybackDevices(devices)).toEqual(devices);
		expect(parsePlaybackDevices([])).toEqual([]);
	});

	it.each([
		['a non-array', {}],
		['an invalid id', [{ id: 'x', name: 'A', type: 'Web', isActive: false }]],
		['an unknown type', [{ id: DEVICE_ID, name: 'A', type: 'Speaker', isActive: false }]],
		['a missing flag', [{ id: DEVICE_ID, name: 'A', type: 'Web' }]],
		['a null entry', [null]]
	])('rejects %s', (_description, value) => {
		expect(() => parsePlaybackDevices(value)).toThrow();
	});
});
