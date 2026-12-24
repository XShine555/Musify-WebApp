import { error } from '@sveltejs/kit';

import type { PageServerLoad } from '#route-types/(app)/search';
import { createApiClient } from '#lib/server/api';
import { streamData } from '#lib/server/stream';
import { loadSearchResults, type SearchCategory } from '#lib/server/discovery-search';
import { readSearchParameters } from '#lib/server/search';

const SEARCH_CATEGORIES: readonly SearchCategory[] = [
	'all',
	'songs',
	'albums',
	'playlists',
	'users'
];

export const load: PageServerLoad = async ({ locals, fetch, url }) => {
	const parameters = readSearchParameters(url);
	const requestedCategory =
		url.searchParams.get('category') ?? (parameters.genre ? 'songs' : 'all');
	const category = SEARCH_CATEGORIES.find((candidate) => candidate === requestedCategory);
	if (!category) {
		error(400, 'Unknown search category.');
	}

	const { query, genre } = parameters;

	const api = createApiClient({ fetch, accessToken: locals.accessToken });

	return {
		category,
		query,
		genre,
		results: streamData(loadSearchResults(api, { ...parameters, category }))
	};
};
