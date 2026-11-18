import { error } from '@sveltejs/kit';

import type { createTypedApiClient } from '#lib/server/api-client';
import { unwrapApiResponse } from '#lib/server/api-client';

const USER_SEARCH_PAGE_SIZE = 24;
const MAX_API_PAGE_NUMBER = 2147483647;

type ApiClient = ReturnType<typeof createTypedApiClient>;

export async function loadUserSearchPage(options: {
	api: ApiClient;
	query: string;
	pageNumber: number;
	signal?: AbortSignal;
}) {
	const { api, query, pageNumber, signal } = options;
	if (!Number.isSafeInteger(pageNumber) || pageNumber < 1 || pageNumber > MAX_API_PAGE_NUMBER) {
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

	if (
		!Array.isArray(result?.items) ||
		!isNonnegativeInteger(result.pageNumber) ||
		Number(result.pageNumber) !== pageNumber ||
		!isNonnegativeInteger(result.totalItemCount) ||
		Number(result.totalItemCount) < result.items.length ||
		typeof result.hasNextPage !== 'boolean' ||
		typeof result.hasPreviousPage !== 'boolean' ||
		(result.hasNextPage && !result.items.length)
	) {
		error(502, 'Musify returned invalid user search pagination.');
	}

	try {
		return {
			query,
			pageNumber,
			totalItemCount: Number(result.totalItemCount),
			hasNextPage: result.hasNextPage,
			users: result.items.map((user) => {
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
		!/^[1-9]\d{0,18}$/.test(value.id) ||
		BigInt(value.id) > 9223372036854775807n ||
		!('name' in value) ||
		typeof value.name !== 'string' ||
		!value.name.trim()
	) {
		throw new Error('Musify returned an invalid user summary.');
	}

	return { id: value.id, name: value.name };
}

function isNonnegativeInteger(value: unknown): boolean {
	if (typeof value !== 'number' && typeof value !== 'string') {
		return false;
	}

	if (typeof value === 'string' && !/^\d+$/.test(value)) {
		return false;
	}

	return Number.isSafeInteger(Number(value)) && Number(value) >= 0;
}
