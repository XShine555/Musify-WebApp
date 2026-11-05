import { error } from '@sveltejs/kit';
import type { RequestHandler } from '#route-types/api/tracks/[id]/cover';

import { proxyArtwork } from '#lib/server/artwork';
import { getApiBaseUrl } from '#lib/server/config';

export const GET: RequestHandler = ({ locals, params, url, fetch }) => {
	if (!locals.user) {
		error(401, 'Inicia sesión para consultar las portadas.');
	}

	return proxyArtwork({
		baseUrl: getApiBaseUrl(),
		fetch,
		accessToken: locals.accessToken,
		kind: 'tracks',
		id: params.id,
		size: url.searchParams.get('size')
	});
};
