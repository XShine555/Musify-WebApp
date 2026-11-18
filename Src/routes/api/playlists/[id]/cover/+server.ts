import type { RequestHandler } from '#route-types/api/playlists/[id]/cover';

import { proxyArtwork } from '#lib/server/artwork';
import { getApiBaseUrl } from '#lib/server/config';

export const GET: RequestHandler = ({ locals, params, url, fetch }) => {
	return proxyArtwork({
		baseUrl: getApiBaseUrl(),
		fetch,
		accessToken: locals.accessToken,
		kind: 'playlists',
		id: params.id,
		size: url.searchParams.get('size')
	});
};
