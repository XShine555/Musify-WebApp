import type { RequestHandler } from '#route-types/api/albums/[id]';
import { changeAlbumImage, changeAlbumWithTracks, deleteAlbum } from '#lib/server/albums';
import { createApiClient } from '#lib/server/api';
import {
	noContent,
	privateJson,
	readJsonBody,
	requireSameOrigin,
	requireUser
} from '#lib/server/endpoint';

export const DELETE: RequestHandler = async ({ locals, request, url, fetch, params }) => {
	requireUser(locals, 'Sign in to delete albums.');
	requireSameOrigin({ request, url });

	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	await deleteAlbum(api, params.id, request.signal);

	return noContent();
};

export const PUT: RequestHandler = async ({ locals, request, url, fetch, params }) => {
	const user = requireUser(locals, 'Sign in to edit albums.');
	requireSameOrigin({ request, url });

	const value = await readJsonBody(request, 'Invalid album request.');
	const api = createApiClient({ fetch, accessToken: locals.accessToken });

	return privateJson(
		await changeAlbumWithTracks(api, { userId: user.sub, albumId: params.id, value })
	);
};

export const PATCH: RequestHandler = async ({ locals, request, url, fetch, params }) => {
	requireUser(locals, 'Sign in to edit albums.');
	requireSameOrigin({ request, url });

	const body = await readJsonBody(request, 'Invalid album request.');
	const api = createApiClient({ fetch, accessToken: locals.accessToken });

	return privateJson(await changeAlbumImage(api, params.id, body));
};
