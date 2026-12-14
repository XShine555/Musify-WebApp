import { describe, expect, it } from 'vitest';

import {
	noContent,
	privateJson,
	readJsonBody,
	requireSameOrigin,
	requireUser,
	toUpstreamStatus
} from '#lib/server/endpoint';

describe('endpoint helpers', () => {
	it('passes upstream error statuses through and turns anything else into 502', () => {
		expect(toUpstreamStatus(400)).toBe(400);
		expect(toUpstreamStatus(404)).toBe(404);
		expect(toUpstreamStatus(599)).toBe(599);
		expect(toUpstreamStatus(399)).toBe(502);
		expect(toUpstreamStatus(200)).toBe(502);
		expect(toUpstreamStatus(600)).toBe(502);
		expect(toUpstreamStatus(0)).toBe(502);
	});

	it('requires the request to come from the application origin', () => {
		const url = new URL('https://musify.example/api/likes');
		const request = (origin?: string) =>
			new Request(url, { method: 'POST', headers: origin ? { origin } : {} });

		expect(() =>
			requireSameOrigin({ request: request('https://musify.example'), url })
		).not.toThrow();
		expect(() => requireSameOrigin({ request: request('https://evil.example'), url })).toThrow(
			expect.objectContaining({ status: 403 })
		);
		expect(() => requireSameOrigin({ request: request(), url })).toThrow(
			expect.objectContaining({ status: 403 })
		);
	});

	it('answers 401 without a session and returns the user with one', () => {
		const user = { sub: '1', name: 'Ana', email: '', picture: '' };
		const locals = (value: typeof user | null) => ({
			user: value,
			accessToken: null,
			accessTokenExpiresAt: null,
			isAdministrator: false
		});

		expect(() => requireUser(locals(null), 'Sign in.')).toThrow(
			expect.objectContaining({ status: 401 })
		);
		expect(requireUser(locals(user), 'Sign in.')).toBe(user);
	});

	it('rejects a body that is not JSON with 400', async () => {
		const request = (body: string) =>
			new Request('https://musify.example', { method: 'POST', body });

		await expect(readJsonBody(request('{"a":1}'), 'Invalid.')).resolves.toEqual({ a: 1 });
		await expect(readJsonBody(request('{'), 'Invalid.')).rejects.toMatchObject({ status: 400 });
	});

	it('marks every response private and non-cacheable', async () => {
		const json = privateJson({ ok: true }, { status: 201 });

		expect(json.status).toBe(201);
		expect(json.headers.get('cache-control')).toBe('private, no-store');
		expect(await json.json()).toEqual({ ok: true });
		expect(noContent().status).toBe(204);
		expect(noContent().headers.get('cache-control')).toBe('private, no-store');
	});
});
