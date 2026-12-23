import type { RequestHandler } from '#route-types/api/tracks/[id]/cover';
import { proxyArtwork } from '#lib/server/artwork';
import { getApiBaseUrl } from '#lib/server/config';

export const GET: RequestHandler = ({ locals, params, request, fetch }) => {
	return proxyArtwork({
		baseUrl: getApiBaseUrl(),
		fetch,
		accessToken: locals.accessToken,
		kind: 'tracks',
		id: params.id,
		request
	});
};
