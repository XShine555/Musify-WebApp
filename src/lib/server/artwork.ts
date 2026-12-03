import { error } from '@sveltejs/kit';

// Matches the API's own cover lifetime. Covers keep one URL per item, so the edit flows reload
// the cached copies after changing a picture.
const COVER_MAX_AGE_SECONDS = 300;
const ALLOWED_SIZES = new Set(['small', 'medium', 'large']);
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
	kind: 'tracks' | 'playlists' | 'albums';
	id: string;
	size: string | null;
}): Promise<Response> {
	const { baseUrl, fetch, accessToken, kind, id, size } = options;

	if (!id.trim() || id === '.' || id === '..') {
		error(400, 'La portada solicitada no es válida.');
	}

	const safeSize = size && ALLOWED_SIZES.has(size) ? size : 'medium';
	const artworkUrl = `${baseUrl.replace(/\/+$/, '')}/${kind}/${encodeURIComponent(id)}/cover?size=${safeSize}`;
	let upstream: Response;

	try {
		upstream = await fetch(artworkUrl, {
			headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
			cache: 'no-store',
			redirect: 'error'
		});
	} catch {
		error(502, 'No se pudo obtener la portada.');
	}

	if (!upstream.ok) {
		return new Response(null, {
			status: upstream.status,
			headers: { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' }
		});
	}

	const contentType = upstream.headers.get('content-type')?.split(';')[0].trim().toLowerCase();

	if (!contentType || !ALLOWED_CONTENT_TYPES.has(contentType)) {
		error(502, 'El formato de la portada no es válido.');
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
