export type ArtworkSize = 'small' | 'medium' | 'large';

export function coverSrcAtSize(src: string | undefined, size: ArtworkSize): string | undefined {
	if (!src) {
		return src;
	}

	try {
		const url = new URL(src, 'http://musify.local');
		if (url.origin !== 'http://musify.local' || !url.pathname.endsWith('/cover')) {
			return src;
		}

		url.searchParams.set('size', size);

		return `${url.pathname}${url.search}${url.hash}`;
	} catch {
		return src;
	}
}

const ARTWORK_SIZES: readonly ArtworkSize[] = ['small', 'medium', 'large'];

/** Every cover URL the app may have cached for one item, one per size. */
export function coverUrlsAtAllSizes(kind: 'tracks' | 'playlists', id: string): string[] {
	return ARTWORK_SIZES.map((size) => `/api/${kind}/${encodeURIComponent(id)}/cover?size=${size}`);
}
