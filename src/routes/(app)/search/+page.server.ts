import { error } from '@sveltejs/kit';

import type { PageServerLoad } from '#route-types/(app)/search';
import { createApiClient } from '#lib/server/api';
import { streamData } from '#lib/server/stream';
import { isIllustrativeRequest } from '#lib/server/demo-session';
import { createSearchLayoutFixture } from '#lib/server/search-layout-fixture';
import { createSearchOverviewFixture } from '#lib/server/discovery-layout-fixture';
import { loadAlbumSearchPage } from '#lib/server/album-search';
import { loadDiscoverySearch } from '#lib/server/discovery-search';
import { loadSearchPage, readSearchParameters } from '#lib/server/search';
import { loadUserSearchPage } from '#lib/server/user-search';

export const load: PageServerLoad = async ({ locals, fetch, url }) => {
	const parameters = readSearchParameters(url);
	const category = url.searchParams.get('category') ?? (parameters.genre ? 'songs' : 'all');
	if (category !== 'songs' && category !== 'all' && category !== 'users' && category !== 'albums') {
		error(400, 'This search category is not implemented.');
	}

	const { query, genre } = parameters;

	if (isIllustrativeRequest(locals)) {
		const search = { ...createSearchLayoutFixture(parameters.query), genre: parameters.genre };
		const overview = createSearchOverviewFixture(search.tracks);
		if (category === 'users') {
			return {
				category,
				query,
				genre,
				results: {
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
				}
			};
		}

		const albumSearch =
			category === 'albums'
				? { albums: overview.albums, totalItemCount: overview.albumCount }
				: null;

		return { category, query, genre, results: { search, overview, userSearch: null, albumSearch } };
	}

	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	const loadResults = async () => {
		if (category === 'users') {
			const [overview, userSearch] = await Promise.all([
				loadDiscoverySearch(api, query),
				loadUserSearchPage({ api, query, pageNumber: parameters.pageNumber })
			]);
			const search = {
				query,
				genre,
				pageNumber: 1,
				totalItemCount: 0,
				hasNextPage: false,
				tracks: []
			};

			return { search, overview, userSearch };
		}

		if (category === 'albums') {
			const [overview, albumSearch] = await Promise.all([
				loadDiscoverySearch(api, query),
				loadAlbumSearchPage({ api, query })
			]);
			const search = {
				query,
				genre: undefined,
				pageNumber: 1,
				totalItemCount: 0,
				hasNextPage: false,
				tracks: []
			};

			return { search, overview, userSearch: null, albumSearch };
		}

		if (category === 'all') {
			const overview = await loadDiscoverySearch(api, query);
			const search = {
				query,
				genre: undefined,
				pageNumber: 1,
				hasNextPage: false,
				totalItemCount: overview.trackCount,
				tracks: overview.tracks
			};

			return { search, overview, userSearch: null, albumSearch: null };
		}

		const [search, overview] = await Promise.all([
			loadSearchPage({ api, ...parameters }),
			loadDiscoverySearch(api, query)
		]);

		return { search, overview, userSearch: null, albumSearch: null };
	};

	return { category, query, genre, results: streamData(loadResults()) };
};
