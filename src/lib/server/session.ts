import { EncryptJWT, jwtDecrypt } from 'jose';
import type { Cookies } from '@sveltejs/kit';

import type { Session } from '#lib/types/auth';

export const SESSION_COOKIE = 'musify_web_app_session';
const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;
const COOKIE_CHUNK_SIZE_CHARACTERS = 3500;
const MAX_CHUNKS = 12;
const AUDIENCE = 'musify-web-app';
const SESSION_CHUNK_COOKIE_PATTERN = new RegExp(`^${SESSION_COOKIE}\\.(\\d+)$`);

type SessionCodec = ReturnType<typeof createSessionCodec>;

const codecsBySecret = new Map<string, SessionCodec>();

function isSession(value: unknown): value is Session {
	if (!value || typeof value !== 'object') {
		return false;
	}

	const session = value as Partial<Session>;

	return Boolean(
		session.user &&
		typeof session.user.sub === 'string' &&
		session.user.sub &&
		['name', 'email', 'picture'].every(
			(key) => typeof session.user?.[key as 'name' | 'email' | 'picture'] === 'string'
		) &&
		typeof session.accessToken === 'string' &&
		session.accessToken &&
		typeof session.idToken === 'string' &&
		session.idToken &&
		(session.refreshToken === undefined || typeof session.refreshToken === 'string') &&
		typeof session.expiresAt === 'number' &&
		Number.isFinite(session.expiresAt)
	);
}

export function createSessionCodec(secret: string) {
	if (secret.length < 32) {
		throw new Error('SESSION_SECRET must contain at least 32 characters.');
	}

	const key = crypto.subtle
		.digest('SHA-256', new TextEncoder().encode(secret))
		.then((digest) => new Uint8Array(digest));

	return {
		async encode(session: Session, ttlSeconds = SESSION_TTL_SECONDS): Promise<string> {
			return new EncryptJWT({ ...session })
				.setProtectedHeader({ alg: 'dir', enc: 'A256GCM' })
				.setIssuedAt()
				.setIssuer(AUDIENCE)
				.setAudience(AUDIENCE)
				.setExpirationTime(Math.floor(Date.now() / 1000) + ttlSeconds)
				.encrypt(await key);
		},
		async decode(token: string | undefined): Promise<Session | null> {
			if (!token) {
				return null;
			}

			try {
				const { payload } = await jwtDecrypt(token, await key, {
					issuer: AUDIENCE,
					audience: AUDIENCE,
					keyManagementAlgorithms: ['dir'],
					contentEncryptionAlgorithms: ['A256GCM']
				});
				if (!isSession(payload)) {
					return null;
				}

				return {
					user: payload.user,
					accessToken: payload.accessToken,
					refreshToken: payload.refreshToken,
					idToken: payload.idToken,
					expiresAt: payload.expiresAt
				};
			} catch {
				return null;
			}
		}
	};
}

/** The codec of a secret, created once because its key derivation does not change. */
export function getSessionCodec(secret: string): SessionCodec {
	let codec = codecsBySecret.get(secret);

	if (!codec) {
		codec = createSessionCodec(secret);
		codecsBySecret.set(secret, codec);
	}

	return codec;
}

function chunkName(index: number): string {
	return index === 0 ? SESSION_COOKIE : `${SESSION_COOKIE}.${index}`;
}

export function readSessionCookie(cookies: Cookies): string | undefined {
	const chunks: string[] = [];
	for (let index = 0; index < MAX_CHUNKS; index++) {
		const value = cookies.get(chunkName(index));
		if (value === undefined) {
			return chunks.length ? chunks.join('') : undefined;
		}

		chunks.push(value);
	}

	return cookies.get(chunkName(MAX_CHUNKS)) === undefined ? chunks.join('') : undefined;
}

export function clearSessionCookie(cookies: Cookies, keep = 0): void {
	for (const { name } of cookies.getAll()) {
		const index = name === SESSION_COOKIE ? 0 : SESSION_CHUNK_COOKIE_PATTERN.exec(name)?.[1];
		if (index !== undefined && Number(index) >= keep) {
			cookies.delete(name, { path: '/' });
		}
	}
}

export function writeSessionCookie(cookies: Cookies, token: string, url: URL): void {
	const count = Math.ceil(token.length / COOKIE_CHUNK_SIZE_CHARACTERS);
	if (count > MAX_CHUNKS) {
		throw new Error('The session exceeds the maximum allowed size.');
	}

	for (let index = 0; index < count; index++) {
		cookies.set(
			chunkName(index),
			token.slice(index * COOKIE_CHUNK_SIZE_CHARACTERS, (index + 1) * COOKIE_CHUNK_SIZE_CHARACTERS),
			{
				path: '/',
				httpOnly: true,
				secure: url.protocol === 'https:',
				sameSite: 'lax',
				maxAge: SESSION_TTL_SECONDS
			}
		);
	}

	clearSessionCookie(cookies, count);
}
