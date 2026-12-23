import type { Cookies } from '@sveltejs/kit';
import { describe, expect, it } from 'vitest';

import { readTheme } from '#lib/server/theme';

function createCookies() {
	const values = new Map<string, string>();

	return {
		get: (name: string) => values.get(name),
		set: (name: string, value: string) => void values.set(name, value)
	} as Cookies;
}

describe('Theme choice', () => {
	it('keeps the theme asked for in the address on the pages opened after it', () => {
		const cookies = createCookies();

		expect(readTheme({ url: new URL('https://musify.test/liked'), cookies })).toBe('dark');
		expect(readTheme({ url: new URL('https://musify.test/?theme=light'), cookies })).toBe('light');
		expect(readTheme({ url: new URL('https://musify.test/liked'), cookies })).toBe('light');
		expect(readTheme({ url: new URL('https://musify.test/?theme=dark'), cookies })).toBe('dark');
	});

	it('ignores a theme that does not exist', () => {
		const cookies = createCookies();

		expect(readTheme({ url: new URL('https://musify.test/?theme=neon'), cookies })).toBe('dark');
	});
});
