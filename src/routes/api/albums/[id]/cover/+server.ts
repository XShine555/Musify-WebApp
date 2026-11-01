import { error } from '@sveltejs/kit';
import type { RequestHandler } from '#route-types/api/albums/[id]/cover';

import { proxyArtwork } from '#lib/server/artwork';
import { getApiBaseUrl } from '#lib/server/config';

export const GET: RequestHandler = ({ locals, params, url, fetch }) => {
	if (!locals.user) {
		error(401, 'Sign in to view album covers.');
	}

	return proxyArtwork({
		baseUrl: getApiBaseUrl(),
		fetch,
		accessToken: locals.accessToken,
		kind: 'albums',
		id: params.id,
		size: url.searchParams.get('size')
	});
};
