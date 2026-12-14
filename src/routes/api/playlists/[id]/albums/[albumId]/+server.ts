import { error } from '@sveltejs/kit';

import type { RequestHandler } from '#route-types/api/playlists/[id]/albums/[albumId]';
import { isUuid } from '#lib/data/ids';
import { createApiClient } from '#lib/server/api';
import { unwrapApiResponse } from '#lib/server/api-client';
import { privateJson, requireSameOrigin, requireUser } from '#lib/server/endpoint';
import { COLLECT_PAGE_SIZE_ITEMS, collectLibraryItems } from '#lib/server/library';
import { loadUserAlbums } from '#lib/server/albums';
import { addPlaylistTracks, loadOwnedPlaylists } from '#lib/server/playlists';

export const POST: RequestHandler = async ({ locals, params, fetch, request, url }) => {
	const user = requireUser(locals, 'Sign in to manage playlists.');
	requireSameOrigin({ request, url });

	if (!isUuid(params.id) || !isUuid(params.albumId)) {
		error(404, 'Playlist or album not found.');
	}

	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	const [playlists, albums] = await Promise.all([
		loadOwnedPlaylists(api, { userId: user.sub }),
		loadUserAlbums(api, user.sub, user.name || user.email)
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
				params: {
					path: { albumId: params.albumId },
					query: { pageNumber, pageSize: COLLECT_PAGE_SIZE_ITEMS }
				},
				cache: 'no-store',
				signal: request.signal
			})
		)
	);
	if (!albumTracks.every((track) => isUuid(track?.id))) {
		error(502, 'Musify returned invalid album tracks.');
	}

	const addedCount = await addPlaylistTracks(
		api,
		params.id,
		albumTracks.map((track) => track.id),
		request.signal
	);

	return privateJson({ addedCount });
};
