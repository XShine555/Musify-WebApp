import { error } from '@sveltejs/kit';
import { dev } from '$app/env';
import type { PageServerLoad } from '#route-types/(app)/mixes/[id]';

import { toMixCollection, toMixTracks } from '#lib/data/home';
import { createApiClient, requireUser, unwrapApiResponse } from '#lib/server/api';
import { isLayoutPreviewEnabled } from '#lib/server/config';
import { createMixesLayoutFixture } from '#lib/server/home-layout-fixture';

export const load: PageServerLoad = async ({ locals, fetch, url, params }) => {
	if (isLayoutPreviewEnabled() && !locals.user) {
		const mix = createMixesLayoutFixture().find((item) => item.id === params.id);
		if (!mix) {
			error(404, 'Mix not found.');
		}

		return { mix };
	}

	requireUser(locals, url);
	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	const response = unwrapApiResponse(
		await api.GET('/mixes/{id}', { params: { path: { id: params.id } }, cache: 'no-store' })
	);

	try {
		const collection = toMixCollection(response);
		const tracks = toMixTracks(response);
		if (collection.id !== params.id) {
			throw new Error('Musify returned a different mix.');
		}

		return { mix: { ...collection, tracks } };
	} catch (cause) {
		const detail = dev && cause instanceof Error ? ` ${cause.message}` : '';
		error(502, `Los datos del mix no son válidos.${detail}`);
	}
};
