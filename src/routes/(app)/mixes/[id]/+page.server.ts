import { error } from '@sveltejs/kit';
import { dev } from '$app/env';

import type { PageServerLoad } from '#route-types/(app)/mixes/[id]';
import { toMixCollection, toMixTracks } from '#lib/data/home';
import { createApiClient, requireSignedInUser } from '#lib/server/api';
import { unwrapApiResponse } from '#lib/server/api-client';
import { streamData } from '#lib/server/stream';

export const load: PageServerLoad = async ({ locals, fetch, url, params }) => {
	requireSignedInUser(locals, url);
	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	const toMix = async () => {
		const response = unwrapApiResponse(
			await api.GET('/mixes/{id}', { params: { path: { id: params.id } }, cache: 'no-store' })
		);

		try {
			const collection = toMixCollection(response);
			const tracks = toMixTracks(response);
			if (collection.id !== params.id) {
				throw new Error('Musify returned a different mix.');
			}

			return { ...collection, tracks };
		} catch (cause) {
			const detail = dev && cause instanceof Error ? ` ${cause.message}` : '';
			error(502, `The mix data is not valid.${detail}`);
		}
	};

	return { mix: streamData(toMix()) };
};
