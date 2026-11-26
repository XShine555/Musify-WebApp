import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from '#route-types/api/playlists/[id]/albums/[albumId]';

import { isUploadIntentId } from '#lib/data/upload';
import { createApiClient, unwrapApiResponse } from '#lib/server/api';
import { collectLibraryItems } from '#lib/server/library';
import { loadUserAlbums } from '#lib/server/albums';
import { addPlaylistTracks, loadOwnedPlaylists } from '#lib/server/playlists';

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

	// The API has no album-to-playlist operation, so the album's tracks are added one by one.
	const albumTracks = await collectLibraryItems(async (pageNumber) =>
		unwrapApiResponse(
			await api.GET('/albums/{albumId}/tracks', {
				params: { path: { albumId: params.albumId }, query: { pageNumber, pageSize: 100 } },
				cache: 'no-store',
				signal: request.signal
			})
		)
	);
	if (!albumTracks.every((track) => isUploadIntentId(track?.id))) {
		error(502, 'Musify returned invalid album tracks.');
	}

	const addedCount = await addPlaylistTracks(
		api,
		params.id,
		albumTracks.map((track) => track.id),
		request.signal
	);

	return json({ addedCount }, { headers: { 'Cache-Control': 'private, no-store' } });
};
