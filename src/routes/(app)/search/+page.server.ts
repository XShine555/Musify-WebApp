import { error } from '@sveltejs/kit';

import type { Genre } from '#lib/data/upload';
import type { PageServerLoad } from '#route-types/(app)/search';
import { createApiClient } from '#lib/server/api';
import { streamData } from '#lib/server/stream';
import { isIllustrativeRequest } from '#lib/server/demo-session';
import { createSearchLayoutFixture } from '#lib/server/search-layout-fixture';
import { createSearchOverviewFixture } from '#lib/server/discovery-layout-fixture';
import {
	countOverview,
	loadSearchResults,
	type SearchCategory
} from '#lib/server/discovery-search';
import { readSearchParameters } from '#lib/server/search';

const SEARCH_CATEGORIES: readonly SearchCategory[] = ['all', 'songs', 'albums', 'users'];

function createSearchResultsFixture(
	category: SearchCategory,
	query: string,
	genre: Genre | undefined
) {
	const search = createSearchLayoutFixture(query);
	const overview = createSearchOverviewFixture(search.tracks);
	const firstPage = { query, pageNumber: 1 };

	return {
		counts: countOverview(overview),
		overview: category === 'all' ? overview : null,
		search: category === 'songs' ? { ...search, ...(genre ? { genre } : {}) } : null,
		albumSearch:
			category === 'albums'
				? {
						...firstPage,
						totalItemCount: overview.albumCount,
						hasNextPage: false,
						albums: overview.albums
					}
				: null,
		userSearch:
			category === 'users'
				? {
						...firstPage,
						totalItemCount: overview.userCount,
						// Keeps the infinite-scroll sentinel so the illustrative page can show its loading state.
						hasNextPage: true,
						users: overview.users
					}
				: null
	};
}

export const load: PageServerLoad = async ({ locals, fetch, url }) => {
	const parameters = readSearchParameters(url);
	const requestedCategory =
		url.searchParams.get('category') ?? (parameters.genre ? 'songs' : 'all');
	const category = SEARCH_CATEGORIES.find((candidate) => candidate === requestedCategory);
	if (!category) {
		error(400, 'This search category is not implemented.');
	}

	const { query, genre } = parameters;

	if (isIllustrativeRequest(locals)) {
		return { category, query, genre, results: createSearchResultsFixture(category, query, genre) };
	}

	const api = createApiClient({ fetch, accessToken: locals.accessToken });

	return {
		category,
		query,
		genre,
		results: streamData(loadSearchResults(api, { ...parameters, category }))
	};
};
