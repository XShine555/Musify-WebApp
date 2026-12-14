import { error } from '@sveltejs/kit';

import { isApiUserId } from '#lib/data/ids';
import { unwrapApiResponse, type ApiClient } from '#lib/server/api-client';
import { isApiPageNumber, readSearchPage } from '#lib/server/pagination';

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
			users: page.items.map((user) => {
				const userSummary = readUserSummary(user);

				return { id: userSummary.id, name: userSummary.name, subtitle: '' };
			})
		};
	} catch {
		error(502, 'Musify returned invalid search users.');
	}
}

function readUserSummary(value: unknown): { id: string; name: string } {
	if (
		typeof value !== 'object' ||
		value === null ||
		!('id' in value) ||
		typeof value.id !== 'string' ||
		!isApiUserId(value.id) ||
		!('name' in value) ||
		typeof value.name !== 'string' ||
		!value.name.trim()
	) {
		throw new Error('Musify returned an invalid user summary.');
	}

	return { id: value.id, name: value.name };
}
