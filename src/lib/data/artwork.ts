const ARTWORK_SIZES = ['small', 'medium', 'large'] as const;

export type ArtworkSize = (typeof ARTWORK_SIZES)[number];

export type CoverKind = 'tracks' | 'playlists' | 'albums';

export function isArtworkSize(value: unknown): value is ArtworkSize {
	return ARTWORK_SIZES.some((size) => size === value);
}

/** The app's artwork route for one item. A revision makes the URL change when the cover does. */
export function coverPath(options: {
	kind: CoverKind;
	id: string;
	size: ArtworkSize;
	revision?: string;
}): string {
	const { kind, id, size, revision } = options;
	const revisionQuery = revision === undefined ? '' : `&revision=${encodeURIComponent(revision)}`;

	return `/api/${kind}/${encodeURIComponent(id)}/cover?size=${size}${revisionQuery}`;
}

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

/** Every cover URL the app may have cached for one item, one per size. */
export function coverUrlsAtAllSizes(kind: 'tracks' | 'playlists', id: string): string[] {
	return ARTWORK_SIZES.map((size) => coverPath({ kind, id, size }));
}
