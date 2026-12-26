import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { readAudioPreferences, saveAudioPreferences } from '#lib/player/audio-preferences';

const stored = new Map<string, string>();

function storeRaw(value: string) {
	saveAudioPreferences({ volume: 1, isMuted: false });
	const [key] = stored.keys();
	stored.set(key, value);
}

beforeEach(() => {
	stored.clear();
	vi.stubGlobal('window', {
		localStorage: {
			getItem: (key: string) => stored.get(key) ?? null,
			setItem: (key: string, value: string) => stored.set(key, value)
		}
	});
});

afterEach(() => vi.unstubAllGlobals());

describe('Audio preferences', () => {
	it('remembers the volume and whether it is muted', () => {
		saveAudioPreferences({ volume: 0.4, isMuted: true });

		expect(readAudioPreferences({ fallbackVolume: 1 })).toEqual({ volume: 0.4, isMuted: true });
	});

	it('uses the fallback without a stored choice and keeps it within range', () => {
		expect(readAudioPreferences({ fallbackVolume: 0.7 })).toEqual({ volume: 0.7, isMuted: false });
		expect(readAudioPreferences({ fallbackVolume: 5 }).volume).toBe(1);
		expect(readAudioPreferences({ fallbackVolume: Number.NaN }).volume).toBe(1);
	});

	it.each([
		['text that is not JSON', '{', { volume: 0.7, isMuted: false }],
		['a list', '[0.2, true]', { volume: 0.7, isMuted: false }],
		['wrong types', '{"volume":"0.2","isMuted":"yes"}', { volume: 0.7, isMuted: false }],
		['only a valid mute', '{"volume":null,"isMuted":true}', { volume: 0.7, isMuted: true }],
		['a volume out of range', '{"volume":-3,"isMuted":false}', { volume: 0, isMuted: false }]
	])('recovers from %s', (_description, value, expected) => {
		storeRaw(value);

		expect(readAudioPreferences({ fallbackVolume: 0.7 })).toEqual(expected);
	});

	it('stores only a volume that audio elements accept', () => {
		saveAudioPreferences({ volume: 9, isMuted: false });
		expect(readAudioPreferences({ fallbackVolume: 0.5 }).volume).toBe(1);

		saveAudioPreferences({ volume: Number.NaN, isMuted: false });
		expect(readAudioPreferences({ fallbackVolume: 0.5 }).volume).toBe(1);
	});

	it('works when the browser blocks its storage', () => {
		const block = () => {
			throw new DOMException('Blocked.', 'SecurityError');
		};

		vi.stubGlobal('window', { localStorage: { getItem: block, setItem: block } });

		expect(() => saveAudioPreferences({ volume: 0.4, isMuted: true })).not.toThrow();
		expect(readAudioPreferences({ fallbackVolume: 0.7 })).toEqual({ volume: 0.7, isMuted: false });
	});
});
