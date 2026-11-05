import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from '#route-types/api/tracks';
import { createApiClient, unwrapApiResponse } from '#lib/server/api';

export const GET: RequestHandler = async ({ locals, url, fetch }) => {
	if (!locals.user) error(401, 'Inicia sesión para consultar el catálogo.');
	const page = Math.max(1, Math.floor(Number(url.searchParams.get('page')) || 1));
	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	const result = await api.GET('/tracks', {
		params: {
			query: { pageNumber: page, pageSize: 24, name: url.searchParams.get('q') || undefined }
		}
	});
	return json(unwrapApiResponse(result), { headers: { 'Cache-Control': 'private, no-store' } });
};
