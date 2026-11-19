import { describe, expect, it } from 'vitest';

import { resolveTheme, themeHref } from '#lib/theme/navigation';

describe('theme navigation', () => {
	it('resolves only the supported light theme', () => {
		expect(resolveTheme(new URL('https://musify.test/library?theme=light'))).toBe('light');
		expect(resolveTheme(new URL('https://musify.test/library?theme=other'))).toBe('dark');
	});

	it('preserves route query and fragment while setting the theme', () => {
		expect(themeHref('/search?query=ambient#results', 'light')).toBe(
			'/search?query=ambient&theme=light#results'
		);
	});

	it('removes stale theme parameters for dark routes and leaves external links intact', () => {
		expect(themeHref('/library?theme=light', 'dark')).toBe('/library');
		expect(themeHref('https://example.test/music', 'light')).toBe('https://example.test/music');
	});
});
