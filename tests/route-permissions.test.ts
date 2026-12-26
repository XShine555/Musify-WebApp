import { describe, expect, it, vi } from 'vitest';

import { answerDemoRequest } from '#lib/server/demo-api';
import { ALBUMS, MIXES, PLAYLISTS } from '#lib/server/demo-catalog';
import {
	ACCESS_TOKEN,
	createEvent,
	respond,
	sendToRoute,
	USER,
	type EventOptions
} from '#tests/support/server-events';

vi.mock('$app/env', () => ({ dev: false }));
vi.mock('$app/env/private', () => ({ API_BASE_URL: 'https://api.example' }));

type RouteModule = Record<string, unknown> & { actions?: Record<string, unknown> };
type Route = { id: string; module: RouteModule };
type Operation = { name: string; routeId: string; method: string; handler: unknown };

const ENDPOINTS = readRoutes(
	import.meta.glob<RouteModule>('/src/routes/**/+server.ts', { eager: true })
);
const PAGES = readRoutes(
	import.meta.glob<RouteModule>('/src/routes/**/+page.server.ts', { eager: true })
);
const LAYOUTS = readRoutes(
	import.meta.glob<RouteModule>('/src/routes/**/+layout.server.ts', { eager: true })
);

const CHANGING_METHODS = ['POST', 'PUT', 'PATCH', 'DELETE', 'fallback'];
const ROUTE_PARAMETERS: Partial<Record<string, string>> = {
	id: '11111111-1111-4111-8111-111111111111',
	albumId: '22222222-2222-4222-8222-222222222222',
	trackId: '33333333-3333-4333-8333-333333333333',
	notificationId: '44444444-4444-4444-8444-444444444444',
	userId: '43',
	kind: 'playlists',
	operation: 'reserve'
};

// Everything else needs an account, so a new route is private unless it is added here on purpose.
const OPERATIONS_WITHOUT_ACCOUNT = ['POST /auth/logout'];
const READS_WITHOUT_ACCOUNT = [
	'/api/albums/[id]/cover',
	'/api/playlists/[id]/cover',
	'/api/playlists/[id]/tracks',
	'/api/search',
	'/api/search/albums',
	'/api/search/playlists',
	'/api/search/users',
	'/api/tracks/[id]/cover',
	'/api/tracks/[id]/stream',
	'/auth/callback',
	'/auth/login',
	'/health'
];
const PAGES_WITHOUT_ACCOUNT = [
	'/',
	'/albums/[id]',
	'/auth',
	'/playlists/[id]',
	'/search',
	'/user/[id]',
	'/user/[id]/songs'
];

/** The id of a route is its address, without the layout groups. */
function readRoutes(modules: Record<string, RouteModule>): Route[] {
	return Object.entries(modules).map(([path, module]) => ({
		id:
			path
				.replace('/src/routes', '')
				.replace(/\/\([^)]+\)/g, '')
				.replace(/\/\+[^/]+$/, '') || '/',
		module
	}));
}

function readParameters(routeId: string): Record<string, string> {
	const names = [...routeId.matchAll(/\[(\w+)\]/g)].map(([, name]) => name);

	return Object.fromEntries(
		names.map((name) => {
			const value = ROUTE_PARAMETERS[name];

			if (value === undefined) {
				throw new Error(`Add a valid value for the route parameter [${name}] to this test.`);
			}

			return [name, value];
		})
	);
}

function toPath(routeId: string, params: Record<string, string>): string {
	return routeId.replace(/\[(\w+)\]/g, (_match, name: string) => params[name]);
}

/** Every handler that changes data: the methods of the endpoints and the form actions of pages. */
function listChangingOperations(): Operation[] {
	const requests = ENDPOINTS.flatMap(({ id, module }) =>
		CHANGING_METHODS.filter((method) => method in module).map((method) => ({
			name: `${method} ${id}`,
			routeId: id,
			method: method === 'fallback' ? 'POST' : method,
			handler: module[method]
		}))
	);
	const actions = PAGES.flatMap(({ id, module }) =>
		Object.entries(module.actions ?? {}).map(([action, handler]) => ({
			name: `POST ${id}?/${action}`,
			routeId: id,
			method: 'POST',
			handler
		}))
	);

	return [...requests, ...actions];
}

function send(operation: Operation, options: Pick<EventOptions, 'visitor' | 'origin'>) {
	const params = readParameters(operation.routeId);

	return sendToRoute(operation.handler, {
		...options,
		path: toPath(operation.routeId, params),
		params,
		method: operation.method,
		headers: { 'content-type': 'application/x-www-form-urlencoded' },
		body: operation.method === 'GET' ? undefined : '{}'
	});
}

/** The administration area hides itself, a page sends to the sign-in and an endpoint answers 401. */
function describeRefusal({ routeId, name }: Pick<Operation, 'routeId' | 'name'>): number {
	if (/^(\/api)?\/admin(\/|$)/.test(routeId)) {
		return 404;
	}

	return name.includes('?/') ? 303 : 401;
}

const operations = listChangingOperations();
const privateOperations = operations.filter(
	({ name }) => !OPERATIONS_WITHOUT_ACCOUNT.includes(name)
);

describe('Routes that change data', () => {
	it('are all found', () => {
		expect(operations.map(({ name }) => name)).toEqual(
			expect.arrayContaining([
				'POST /api/likes/toggle',
				'PUT /api/listens/[id]/progress',
				'PATCH /api/tracks/[id]',
				'DELETE /api/playlists/[id]/tracks/[trackId]',
				'POST /user/[id]?/follow',
				...OPERATIONS_WITHOUT_ACCOUNT
			])
		);
	});

	it.each(privateOperations)('$name refuses a visitor without a session', async (operation) => {
		const { response, upstreamRequests } = await send(operation, { visitor: 'anonymous' });

		expect(response.status).toBe(describeRefusal(operation));
		expect(upstreamRequests).toEqual([]);
	});

	it.each(operations)('$name refuses a request from another origin', async (operation) => {
		for (const origin of ['https://other.example', null]) {
			const { response, upstreamRequests } = await send(operation, {
				visitor: 'administrator',
				origin
			});

			expect(response.status).toBe(403);
			expect(upstreamRequests).toEqual([]);
		}
	});

	// Without this, a route that refuses everyone would pass the checks above.
	it.each(privateOperations)('$name lets its own signed-in page through', async (operation) => {
		const { response } = await send(operation, { visitor: 'administrator' });

		expect([303, 401, 403, 404]).not.toContain(response.status);
	});

	it.each(operations.filter(({ routeId }) => routeId.startsWith('/api/admin/')))(
		'$name hides from a member who is not an administrator',
		async (operation) => {
			const { response, upstreamRequests } = await send(operation, { visitor: 'member' });

			expect(response.status).toBe(404);
			expect(upstreamRequests).toEqual([]);
		}
	);
});

describe('Routes that read data', () => {
	const reads = ENDPOINTS.filter(({ module }) => 'GET' in module).map(({ id, module }) => ({
		name: `GET ${id}`,
		routeId: id,
		method: 'GET',
		handler: module.GET
	}));

	it.each(reads.filter(({ routeId }) => !READS_WITHOUT_ACCOUNT.includes(routeId)))(
		'$name refuses a visitor without a session',
		async (operation) => {
			const { response, upstreamRequests } = await send(operation, { visitor: 'anonymous' });

			expect(response.status).toBe(describeRefusal(operation));
			expect(upstreamRequests).toEqual([]);
		}
	);

	it('lists no public route that no longer exists', () => {
		expect(reads.map(({ routeId }) => routeId)).toEqual(
			expect.arrayContaining(READS_WITHOUT_ACCOUNT)
		);
		expect(PAGES.map(({ id }) => id)).toEqual(expect.arrayContaining(PAGES_WITHOUT_ACCOUNT));
	});
});

describe('Pages', () => {
	it.each(PAGES.filter(({ id }) => !PAGES_WITHOUT_ACCOUNT.includes(id)))(
		'$id asks a visitor without a session to sign in',
		async ({ id, module }) => {
			const params = readParameters(id);
			const path = toPath(id, params);
			const { response, upstreamRequests } = await sendToRoute(module.load, {
				path,
				params,
				visitor: 'anonymous'
			});

			if (id.startsWith('/admin')) {
				expect(response.status).toBe(404);
			} else {
				expect(response.status).toBe(303);
				expect(response.headers.get('location')).toBe(`/auth?returnTo=${encodeURIComponent(path)}`);
			}

			expect(upstreamRequests).toEqual([]);
		}
	);

	it.each([
		...LAYOUTS.map((layout) => ({ ...layout, kind: 'layout' })),
		...PAGES.map((page) => ({ ...page, kind: 'page' }))
	])('the $kind of $id never sends the tokens of the session to the browser', async (page) => {
		const demoIds: Partial<Record<string, string>> = {
			'/albums/[id]': ALBUMS[0].id,
			'/albums/[id]/edit': ALBUMS.find((album) => album.ownerUserId === USER.sub)?.id,
			'/mixes/[id]': MIXES[0].id,
			'/playlists/[id]': PLAYLISTS[0].playlist.id,
			'/user/[id]': USER.sub,
			'/user/[id]/songs': USER.sub
		};
		const params: Record<string, string> = page.id.includes('[id]')
			? { id: demoIds[page.id] ?? '' }
			: {};
		const { response, result } = await respond(
			page.module.load,
			createEvent({
				path: toPath(page.id, params),
				params,
				visitor: 'administrator',
				fetch: async (input, init) => answerDemoRequest(new Request(input, init))
			})
		);

		expect(response.status).toBeLessThan(400);
		const content = await Promise.all(Object.values(result ?? {}));
		expect(JSON.stringify(content)).not.toContain(ACCESS_TOKEN);
	});
});
