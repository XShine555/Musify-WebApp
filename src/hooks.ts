import type { Reroute } from '@sveltejs/kit/hooks';

import { resolveRouteCase } from '#lib/utils/route-case';

export const reroute: Reroute = ({ url }) => {
	return resolveRouteCase(url.pathname) ?? undefined;
};
