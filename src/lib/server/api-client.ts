import createClient from 'openapi-fetch';
import { error } from '@sveltejs/kit';

import type { components, paths } from '#lib/api/schema';

type PlaylistUpdateRequest = {
	newName: string;
	newDescription: string | null;
	newPictureIntentId: string | null;
	newVisibility: components['schemas']['PlayListVisibility'] | null;
};

type PlaylistUpdateOperation = Omit<paths['/playlists/{id}']['put'], 'requestBody'> & {
	requestBody: {
		content: {
			'application/json': PlaylistUpdateRequest;
		};
	};
};

// The checked-in OpenAPI snapshot predates the backend UpdatePlayListRequest DTO.
type ApiPaths = Omit<paths, '/playlists/{id}'> & {
	'/playlists/{id}': Omit<paths['/playlists/{id}'], 'put'> & {
		put: PlaylistUpdateOperation;
	};
};

export function createTypedApiClient(options: {
	baseUrl: string;
	fetch: typeof fetch;
	accessToken?: string | null;
}) {
	return createClient<ApiPaths>({
		baseUrl: options.baseUrl,
		fetch: options.fetch,
		headers: options.accessToken ? { Authorization: `Bearer ${options.accessToken}` } : undefined
	});
}

export function unwrapApiResponse<T>(result: { data?: T; error?: unknown; response: Response }): T {
	if (result.error !== undefined || result.data === undefined) {
		const status = result.response.status;

		error(
			status >= 400 && status <= 599 ? status : 502,
			'No se pudo completar la petición a Musify.'
		);
	}

	return result.data;
}
