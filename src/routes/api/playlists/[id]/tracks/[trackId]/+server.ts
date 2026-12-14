import type { RequestHandler } from '#route-types/api/playlists/[id]/tracks/[trackId]';
import { createApiClient } from '#lib/server/api';
import { noContent, requireSameOrigin, requireUser } from '#lib/server/endpoint';
import { removePlaylistTrack } from '#lib/server/playlists';

export const DELETE: RequestHandler = async ({ locals, request, url, fetch, params }) => {
	const user = requireUser(locals, 'Sign in to change playlists.');
	requireSameOrigin({ request, url });

	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	await removePlaylistTrack(api, user.sub, params.id, params.trackId, request.signal);

	return noContent();
};
