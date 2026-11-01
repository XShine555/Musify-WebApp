import { describe, expect, it } from 'vitest';
import type { Cookies } from '@sveltejs/kit';
import type { Session } from '../src/lib/types/auth';
import { safeReturnTo } from '../src/lib/server/return-to';
import {
	SESSION_COOKIE,
	clearSessionCookie,
	createSessionCodec,
	readSessionCookie,
	writeSessionCookie
} from '../src/lib/server/session';

const session: Session = {
	user: { sub: '42', name: 'Alex', email: '', picture: '' },
	accessToken: 'backend-secret-token',
	refreshToken: 'refresh-secret-token',
	idToken: 'identity-secret-token',
	expiresAt: 2000000000
};
const secret = 'a-session-secret-for-tests-only-123456789';

describe('authentication redirects', () => {
	it.each([
		'https://evil.example',
		'//evil.example',
		'/\\evil.example',
		'/\nevil.example',
		'javascript:alert(1)'
	])('rejects external or ambiguous destinations: %s', (value) => {
		expect(safeReturnTo(value)).toBe('/');
	});
	it('preserves a local path with filters', () => {
		expect(safeReturnTo('/library?q=indie#tracks')).toBe('/library?q=indie#tracks');
	});
	it('prevents returning to authentication routes and creating redirect loops', () => {
		expect(safeReturnTo('/auth?returnTo=/auth')).toBe('/');
		expect(safeReturnTo('/auth/login')).toBe('/');
	});
});

describe('encrypted sessions', () => {
	it('preserves the session without exposing tokens in the cookie value', async () => {
		const codec = createSessionCodec(secret);
		const token = await codec.encode(session);
		expect(token).not.toContain(session.accessToken);
		expect(await codec.decode(token)).toEqual(session);
	});
	it('rejects tampered cookies and keys from another client', async () => {
		const codec = createSessionCodec(secret);
		const token = await codec.encode(session);
		const parts = token.split('.');
		parts[3] = `${parts[3][0] === 'A' ? 'B' : 'A'}${parts[3].slice(1)}`;
		expect(await codec.decode(parts.join('.'))).toBeNull();
		expect(await createSessionCodec(`${secret}-other`).decode(token)).toBeNull();
	});
	it('rejects expired sessions and weak secrets', async () => {
		const codec = createSessionCodec(secret);
		expect(await codec.decode(await codec.encode(session, -1))).toBeNull();
		expect(() => createSessionCodec('short')).toThrow();
	});
	it('reassembles large cookies and removes old chunks without affecting the other client', () => {
		const values = new Map<string, string>([['mf_session', 'existing-app']]);
		const options: Record<string, unknown>[] = [];
		const cookies = {
			get: (name: string) => values.get(name),
			getAll: () => [...values].map(([name, value]) => ({ name, value })),
			set: (name: string, value: string, settings: Record<string, unknown>) => {
				values.set(name, value);
				options.push(settings);
			},
			delete: (name: string) => values.delete(name)
		} as unknown as Cookies;
		const token = 'x'.repeat(9000);
		writeSessionCookie(cookies, token, new URL('https://musify.example'));
		expect(readSessionCookie(cookies)).toBe(token);
		expect(options.every((item) => item.httpOnly && item.secure && item.sameSite === 'lax')).toBe(
			true
		);
		writeSessionCookie(cookies, 'short', new URL('https://musify.example'));
		expect(values.has(`${SESSION_COOKIE}.1`)).toBe(false);
		clearSessionCookie(cookies);
		expect(readSessionCookie(cookies)).toBeUndefined();
		expect(values.get('mf_session')).toBe('existing-app');
	});
});
