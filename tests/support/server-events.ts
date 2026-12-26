import { isHttpError, isRedirect, type Cookies, type RequestEvent } from '@sveltejs/kit';

export const APP_ORIGIN = 'https://musify.example';
export const ACCESS_TOKEN = 'private-access-token';
export const USER = { sub: '1000', name: 'Alex', email: '', picture: '' };

type Visitor = 'anonymous' | 'member' | 'administrator';

type UpstreamAnswer = (request: Request) => Response;

export type EventOptions = {
	path: string;
	method?: string;
	/** Sent as JSON unless it is a string. */
	body?: unknown;
	/** The `Origin` header; null leaves it out, as a request that is not from a browser. */
	origin?: string | null;
	headers?: Record<string, string>;
	params?: Record<string, string>;
	visitor?: Visitor;
	fetch?: typeof fetch;
	cookies?: CookieJar;
};

/** The cookies of a browser, with the attributes each one was stored with. */
export class CookieJar {
	readonly values: Map<string, string>;
	readonly options = new Map<string, Record<string, unknown>>();

	constructor(values: Record<string, string> = {}) {
		this.values = new Map(Object.entries(values));
	}

	get(name: string): string | undefined {
		return this.values.get(name);
	}

	getAll(): { name: string; value: string }[] {
		return [...this.values].map(([name, value]) => ({ name, value }));
	}

	set(name: string, value: string, options: Record<string, unknown>): void {
		this.values.set(name, value);
		this.options.set(name, options);
	}

	delete(name: string): void {
		this.values.delete(name);
	}
}

export function asCookies(jar: CookieJar): Cookies {
	return jar as unknown as Cookies;
}

/** The parts of a SvelteKit request event that endpoints, actions and `load` functions use. */
export function createEvent(options: EventOptions): RequestEvent {
	const { path, method = 'GET', body, origin = APP_ORIGIN, params = {} } = options;
	const visitor = options.visitor ?? 'member';
	const url = new URL(path, APP_ORIGIN);
	const headers = new Headers(options.headers);

	if (origin !== null) {
		headers.set('origin', origin);
	}

	return {
		url,
		params,
		request: new Request(url, {
			method,
			headers,
			body: body === undefined || typeof body === 'string' ? body : JSON.stringify(body)
		}),
		cookies: asCookies(options.cookies ?? new CookieJar()),
		fetch: options.fetch ?? createUpstream().fetch,
		setHeaders: () => {},
		depends: () => {},
		locals: {
			user: visitor === 'anonymous' ? null : USER,
			accessToken: visitor === 'anonymous' ? null : ACCESS_TOKEN,
			accessTokenExpiresAt: visitor === 'anonymous' ? null : Date.now() / 1000 + 3600,
			isAdministrator: visitor === 'administrator'
		}
	} as unknown as RequestEvent;
}

/** Stands in for the Musify API and remembers what it was asked. */
function createUpstream(answer: UpstreamAnswer = () => new Response(null, { status: 204 })) {
	const requests: Request[] = [];
	const upstreamFetch: typeof fetch = async (input, init) => {
		const request = new Request(input, init);
		requests.push(request.clone());

		return answer(request);
	};

	return { requests, fetch: upstreamFetch };
}

/** Runs a handler and turns the errors and redirects it throws into responses, as SvelteKit does. */
export async function respond(
	handler: unknown,
	event: RequestEvent
): Promise<{ response: Response; result: unknown }> {
	if (typeof handler !== 'function') {
		throw new Error('The route does not export this handler.');
	}

	try {
		const result: unknown = await handler(event);

		return { result, response: result instanceof Response ? result : Response.json(null) };
	} catch (cause) {
		if (isRedirect(cause)) {
			const headers = { location: String(cause.location) };

			return { result: undefined, response: new Response(null, { status: cause.status, headers }) };
		}

		if (isHttpError(cause)) {
			return { result: undefined, response: Response.json(cause.body, { status: cause.status }) };
		}

		throw cause;
	}
}

/** Sends a request to one of this app's routes, with the given answer of the Musify API behind it. */
export async function sendToRoute(
	handler: unknown,
	request: Omit<EventOptions, 'fetch'>,
	answer?: UpstreamAnswer
): Promise<{ response: Response; result: unknown; upstreamRequests: Request[] }> {
	const upstream = createUpstream(answer);
	const outcome = await respond(handler, createEvent({ ...request, fetch: upstream.fetch }));

	return { ...outcome, upstreamRequests: upstream.requests };
}
