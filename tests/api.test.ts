import { expect, it } from 'vitest';
import { createTypedApiClient } from '../src/lib/server/api-client';

it('isolates tokens between users and serializes filters', async () => {
	const requests: Request[] = [];
	const fetcher: typeof fetch = async (input) => {
		requests.push(input as Request);
		return Response.json({ items: [], totalItemCount: 0 });
	};
	const first = createTypedApiClient({
		baseUrl: 'https://api.example',
		fetch: fetcher,
		accessToken: 'user-a'
	});
	const second = createTypedApiClient({
		baseUrl: 'https://api.example',
		fetch: fetcher,
		accessToken: 'user-b'
	});
	const anonymous = createTypedApiClient({ baseUrl: 'https://api.example', fetch: fetcher });
	await Promise.all([
		first.GET('/tracks', {
			params: { query: { name: 'indie & soul', pageNumber: 2, pageSize: 24 } }
		}),
		second.GET('/tracks'),
		anonymous.GET('/tracks')
	]);
	expect(requests.map((request) => request.headers.get('authorization'))).toEqual([
		'Bearer user-a',
		'Bearer user-b',
		null
	]);
	expect(new URL(requests[0].url).searchParams.get('name')).toBe('indie & soul');
	expect(new URL(requests[0].url).searchParams.get('pageNumber')).toBe('2');
});
