import { goto } from '$app/navigation';

import { resolveHref } from '#lib/utils/resolve-href.ts';

/**
 * Navigates to the current page with each search parameter change applied, keeping scroll and
 * focus. An empty value or list removes the parameter; a list repeats it once per value.
 */
export function showSearchParams(
	url: { href: string },
	changes: Record<string, string | readonly string[]>,
	options: { replace: boolean }
): Promise<void> {
	const next = new URL(url.href);

	for (const [name, value] of Object.entries(changes)) {
		next.searchParams.delete(name);

		const values = typeof value === 'string' ? [value] : value;

		for (const item of values.filter(Boolean)) {
			next.searchParams.append(name, item);
		}
	}

	return goto(resolveHref(`${next.pathname}${next.search}`), {
		reset: false,
		replace: options.replace
	});
}
