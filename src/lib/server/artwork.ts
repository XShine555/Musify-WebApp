import { createHash } from 'node:crypto';
import { error } from '@sveltejs/kit';

import { isArtworkSize, type CoverKind } from '#lib/data/artwork';

// Matches the API's own cover lifetime. Covers keep one URL per item, so the edit flows reload
// the cached copies after changing a picture.
const COVER_MAX_AGE_SECONDS = 300;
// An older copy is shown at once while the browser checks it in the background. A URL that never
// expires is not possible: the API reports no change when a new picture finishes processing.
const COVER_STALE_SECONDS = 24 * 60 * 60;
const COVER_CACHE_CONTROL = `private, max-age=${COVER_MAX_AGE_SECONDS}, stale-while-revalidate=${COVER_STALE_SECONDS}`;
const DEFAULT_ARTWORK_SIZE = 'medium';
const ALLOWED_CONTENT_TYPES = new Set([
	'image/webp',
	'image/png',
	'image/jpeg',
	'image/avif',
	'image/gif'
]);

export async function proxyArtwork(options: {
	baseUrl: string;
	fetch: typeof fetch;
	accessToken: string | null;
	kind: CoverKind;
	id: string;
	request: Request;
}): Promise<Response> {
	const { baseUrl, fetch, accessToken, kind, id, request } = options;
	const size = new URL(request.url).searchParams.get('size');

	if (!id.trim() || id === '.' || id === '..') {
		error(400, 'The requested cover is not valid.');
	}

	const safeSize = isArtworkSize(size) ? size : DEFAULT_ARTWORK_SIZE;
	const artworkUrl = `${baseUrl}/${kind}/${encodeURIComponent(id)}/cover?size=${safeSize}`;
	let upstream: Response;

	try {
		upstream = await fetch(artworkUrl, {
			headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
			cache: 'no-store',
			redirect: 'error',
			signal: request.signal
		});
	} catch {
		error(502, 'The cover could not be retrieved.');
	}

	if (!upstream.ok) {
		return new Response(null, {
			status: upstream.status,
			headers: { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' }
		});
	}

	const contentType = upstream.headers.get('content-type')?.split(';')[0].trim().toLowerCase();

	if (!contentType || !ALLOWED_CONTENT_TYPES.has(contentType)) {
		error(502, 'The cover format is not valid.');
	}

	const image = await upstream.arrayBuffer();
	const etag = `"${createHash('sha256').update(new Uint8Array(image)).digest('base64url')}"`;

	// SvelteKit answers 304 when the browser already has this entity tag.
	return new Response(image, {
		headers: {
			'Cache-Control': COVER_CACHE_CONTROL,
			'X-Content-Type-Options': 'nosniff',
			'Content-Type': contentType,
			ETag: etag
		}
	});
}
