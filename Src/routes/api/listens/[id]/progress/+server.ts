import { error } from '@sveltejs/kit';
import type { RequestHandler } from '#route-types/api/listens/[id]/progress';

import { createApiClient } from '#lib/server/api';

export const PUT: RequestHandler = async ({ locals, params, request, url, fetch }) => {
	if (!locals.user) {
		error(401, 'Inicia sesión para registrar la escucha.');
	}

	if (request.headers.get('origin') !== url.origin) {
		error(403, 'El origen de la petición no es válido.');
	}

	let body: unknown;

	try {
		body = await request.json();
	} catch {
		error(400, 'La petición no es válida.');
	}

	if (
		typeof body !== 'object' ||
		body === null ||
		!('playedSeconds' in body) ||
		typeof body.playedSeconds !== 'number' ||
		!Number.isFinite(body.playedSeconds) ||
		body.playedSeconds < 0
	) {
		error(400, 'El tiempo de escucha no es válido.');
	}

	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	const result = await api.PUT('/tracks/listens/{listenId}/progress', {
		params: { path: { listenId: params.id } },
		body: { playedSeconds: body.playedSeconds },
		cache: 'no-store'
	});

	if (!result.response.ok) {
		const status = result.response.status;
		error(status >= 400 && status <= 599 ? status : 502, 'No se pudo registrar la escucha.');
	}

	return new Response(null, { status: 204, headers: { 'Cache-Control': 'private, no-store' } });
};
