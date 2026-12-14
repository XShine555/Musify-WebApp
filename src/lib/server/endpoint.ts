import { error, json } from '@sveltejs/kit';

import type { SessionUser } from '#lib/types/auth';

const PRIVATE_NO_STORE_HEADERS = { 'Cache-Control': 'private, no-store' };
const MIN_ERROR_STATUS = 400;
const MAX_ERROR_STATUS = 599;
const BAD_GATEWAY_STATUS = 502;

/** Passes an upstream error status through and turns anything else into a bad gateway. */
export function toUpstreamStatus(status: number): number {
	return status >= MIN_ERROR_STATUS && status <= MAX_ERROR_STATUS ? status : BAD_GATEWAY_STATUS;
}

export function requireUser(locals: App.Locals, message: string): SessionUser {
	if (!locals.user) {
		error(401, message);
	}

	return locals.user;
}

export function requireSameOrigin(event: { request: Request; url: URL }): void {
	if (event.request.headers.get('origin') !== event.url.origin) {
		error(403, 'Invalid request origin.');
	}
}

export async function readJsonBody(request: Request, message: string): Promise<unknown> {
	try {
		return await request.json();
	} catch {
		error(400, message);
	}
}

export function privateJson(data: unknown, options: { status?: number } = {}): Response {
	return json(data, { status: options.status, headers: PRIVATE_NO_STORE_HEADERS });
}

export function noContent(): Response {
	return new Response(null, { status: 204, headers: PRIVATE_NO_STORE_HEADERS });
}
