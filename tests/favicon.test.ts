import { describe, expect, it } from 'vitest';

import { createFaviconHref } from '#lib/theme/favicon';

describe('createFaviconHref', () => {
	it('draws the brand symbol with the given accent color', () => {
		const href = createFaviconHref(' #6982c9 ');

		expect(href?.startsWith('data:image/svg+xml,')).toBe(true);
		expect(decodeURIComponent(href ?? '')).toContain('fill="#6982c9"');
		expect(decodeURIComponent(createFaviconHref('rgb(105, 130, 201)') ?? '')).toContain(
			'fill="rgb(105, 130, 201)"'
		);
	});

	it('refuses values that are not a plain color', () => {
		expect(createFaviconHref('')).toBeNull();
		expect(createFaviconHref('red" onload="alert(1)')).toBeNull();
		expect(createFaviconHref('url(#gradient)')).toBeNull();
	});
});
