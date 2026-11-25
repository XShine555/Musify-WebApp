import { error } from '@sveltejs/kit';
import type { PageServerLoad } from '#route-types/(app)/search';

import { createApiClient } from '#lib/server/api';
import { isDemoMode } from '#lib/server/config';
import { createSearchLayoutFixture } from '#lib/server/search-layout-fixture';
import { createSearchOverviewFixture } from '#lib/server/discovery-layout-fixture';
import { loadDiscoverySearch } from '#lib/server/discovery-search';
import { loadSearchPage, readSearchParameters } from '#lib/server/search';
import { loadUserSearchPage } from '#lib/server/user-search';

export const load: PageServerLoad = async ({ locals, fetch, url }) => {
	const parameters = readSearchParameters(url);
	const category = url.searchParams.get('category') ?? (parameters.genre ? 'songs' : 'all');
	if (category !== 'songs' && category !== 'all' && category !== 'users') {
		error(400, 'This search category is not implemented.');
	}

	if (isDemoMode() && !locals.user) {
		const search = { ...createSearchLayoutFixture(parameters.query), genre: parameters.genre };
		const overview = createSearchOverviewFixture(search.tracks);
		if (category === 'users') {
			return {
				category,
				search,
				overview,
				userSearch: {
					query: parameters.query,
					pageNumber: 1,
					totalItemCount: overview.userCount,
					// Keeps the infinite-scroll sentinel so the illustrative page can show its loading state.
					hasNextPage: true,
					users: overview.users
				}
			};
		}

		return {
			category,
			search,
			overview,
			userSearch: null
		};
	}

	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	if (category === 'users') {
		const [overview, userSearch] = await Promise.all([
			loadDiscoverySearch(api, parameters.query),
			loadUserSearchPage({
				api,
				query: parameters.query,
				pageNumber: parameters.pageNumber
			})
		]);

		return {
			category,
			search: {
				query: parameters.query,
				genre: parameters.genre,
				pageNumber: 1,
				totalItemCount: 0,
				hasNextPage: false,
				tracks: []
			},
			overview,
			userSearch
		};
	}

	if (category === 'all') {
		const overview = await loadDiscoverySearch(api, parameters.query);

		return {
			category,
			overview,
			userSearch: null,
			search: {
				query: parameters.query,
				genre: undefined,
				pageNumber: 1,
				hasNextPage: false,
				totalItemCount: overview.trackCount,
				tracks: overview.tracks
			}
		};
	}

	const [search, overview] = await Promise.all([
		loadSearchPage({ api, ...parameters }),
		loadDiscoverySearch(api, parameters.query)
	]);

	return {
		category,
		search,
		overview,
		userSearch: null
	};
};
