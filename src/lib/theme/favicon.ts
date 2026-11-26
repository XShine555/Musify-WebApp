// Same geometry as the sidebar symbol in components/layout/Brand.svelte, centered in a square icon.
const BRAND_SYMBOL_SHAPES = [
	'<rect x="1.25" y="11" width="3.5" height="5" rx="1.75"/>',
	'<rect x="7" y="9" width="3.5" height="9" rx="1.75"/>',
	'<rect x="12.75" y="6" width="3.5" height="15" rx="1.75"/>',
	'<rect x="18.5" y="3" width="3.5" height="21" rx="1.75"/>',
	'<path d="M24.25 8.02C24.25 6.37 26.13 5.45 27.42 6.46L34.37 11.91C35.4 12.72 35.4 14.28 34.37 15.09L27.42 20.54C26.13 21.55 24.25 20.63 24.25 18.98V8.02Z"/>'
].join('');

// Accepts the forms a computed CSS color can take, and nothing that could break out of the attribute.
const CSS_COLOR_PATTERN = /^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%/]+\)|[a-z]+)$/i;

export function createFaviconHref(color: string): string | null {
	const normalizedColor = color.trim();
	if (!CSS_COLOR_PATTERN.test(normalizedColor)) {
		return null;
	}

	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 36 36"><g transform="translate(0 4.5)" fill="${normalizedColor}">${BRAND_SYMBOL_SHAPES}</g></svg>`;

	return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
