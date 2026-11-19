import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from '#route-types/api/playlists/[id]/albums/[albumId]';

import { isUploadIntentId } from '#lib/data/upload';
import { createApiClient, unwrapApiResponse } from '#lib/server/api';
import { loadUserAlbums } from '#lib/server/albums';
import { loadOwnedPlaylists } from '#lib/server/playlists';

export const POST: RequestHandler = async ({ locals, params, fetch, request, url }) => {
	if (!locals.user) {
		error(401, 'Sign in to manage playlists.');
	}

	if (request.headers.get('origin') !== url.origin) {
		error(403, 'Invalid request origin.');
	}

	if (!isUploadIntentId(params.id) || !isUploadIntentId(params.albumId)) {
		error(404, 'Playlist or album not found.');
	}

	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	const [playlists, albums] = await Promise.all([
		loadOwnedPlaylists(api, locals.user.sub),
		loadUserAlbums(api, locals.user.sub, locals.user.name || locals.user.email)
	]);
	if (
		!playlists.some((playlist) => playlist.id === params.id) ||
		!albums.some((album) => album.id === params.albumId)
	) {
		error(404, 'Playlist or album not found.');
	}

	const result = unwrapApiResponse(
		await api.POST('/playlists/{id}/albums/{albumId}', {
			params: { path: { id: params.id, albumId: params.albumId } },
			cache: 'no-store'
		})
	);
	const addedCount = Number(result.addedCount);
	if (!Number.isSafeInteger(addedCount) || addedCount < 0) {
		error(502, 'Musify returned an invalid album playlist result.');
	}

	return json({ addedCount }, { headers: { 'Cache-Control': 'private, no-store' } });
};
