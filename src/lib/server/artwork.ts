import { error } from '@sveltejs/kit';

import { isArtworkSize, type CoverKind } from '#lib/data/artwork';

// Matches the API's own cover lifetime. Covers keep one URL per item, so the edit flows reload
// the cached copies after changing a picture.
const COVER_MAX_AGE_SECONDS = 300;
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
	size: string | null;
}): Promise<Response> {
	const { baseUrl, fetch, accessToken, kind, id, size } = options;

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
			redirect: 'error'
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

	return new Response(upstream.body, {
		status: 200,
		headers: {
			'Cache-Control': `private, max-age=${COVER_MAX_AGE_SECONDS}`,
			'X-Content-Type-Options': 'nosniff',
			'Content-Type': contentType
		}
	});
}
