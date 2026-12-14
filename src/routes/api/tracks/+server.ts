import type { RequestHandler } from '#route-types/api/tracks';
import { createApiClient } from '#lib/server/api';
import { unwrapApiResponse } from '#lib/server/api-client';
import { privateJson } from '#lib/server/endpoint';

const TRACK_PAGE_SIZE_ITEMS = 24;

export const GET: RequestHandler = async ({ locals, url, fetch }) => {
	const page = Math.max(1, Math.floor(Number(url.searchParams.get('page')) || 1));
	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	const result = await api.GET('/tracks', {
		params: {
			query: {
				pageNumber: page,
				pageSize: TRACK_PAGE_SIZE_ITEMS,
				name: url.searchParams.get('q') || undefined
			}
		}
	});

	return privateJson(unwrapApiResponse(result));
};
