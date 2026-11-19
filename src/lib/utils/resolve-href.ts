import { resolve } from '$app/paths';
import type { ResolvedPathname } from '$app/types';

/**
 * Resolves an internal path (for example "/library?theme=light") against the configured base path.
 * The input is built at runtime, so it cannot satisfy the literal route types of `resolve()`.
 */
export function resolveHref(href: string): ResolvedPathname {
	const pathname = href.startsWith('/') ? href.slice(1) : href;

	return resolve(...([pathname] as Parameters<typeof resolve>));
}
