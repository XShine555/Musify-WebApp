export type Theme = 'dark' | 'light';

export function resolveTheme(url: { searchParams: { get(name: string): string | null } }): Theme {
	return url.searchParams.get('theme') === 'light' ? 'light' : 'dark';
}

export function themeHref(href: string, theme: Theme): string {
	const url = new URL(href, 'https://musify.invalid');
	if (url.origin !== 'https://musify.invalid') {
		return href;
	}

	if (theme === 'light') {
		url.searchParams.set('theme', 'light');
	} else {
		url.searchParams.delete('theme');
	}

	return `${url.pathname}${url.search}${url.hash}`;
}
