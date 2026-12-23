import { error } from '@sveltejs/kit';

import { toSearchUser } from '#lib/data/search';
import { unwrapApiResponse, type ApiClient } from '#lib/server/api-client';
import { convertItems, isApiPageNumber, readSearchPage } from '#lib/server/pagination';

const USER_SEARCH_PAGE_SIZE = 24;

export async function loadUserSearchPage(options: {
	api: ApiClient;
	query: string;
	pageNumber: number;
	signal?: AbortSignal;
}) {
	const { api, query, pageNumber, signal } = options;
	if (!isApiPageNumber(pageNumber)) {
		error(400, 'Invalid user search page.');
	}

	const result = unwrapApiResponse(
		await api.GET('/users', {
			params: {
				query: {
					usernameSearch: query || undefined,
					pageNumber,
					pageSize: USER_SEARCH_PAGE_SIZE
				}
			},
			cache: 'no-store',
			signal
		})
	);

	const page = readSearchPage(result, {
		pageNumber,
		message: 'Musify returned invalid user search pagination.'
	});

	try {
		return {
			query,
			pageNumber,
			totalItemCount: page.totalItemCount,
			hasNextPage: page.hasNextPage,
			users: convertItems(page.items, toSearchUser)
		};
	} catch {
		error(502, 'Musify returned invalid search users.');
	}
}
