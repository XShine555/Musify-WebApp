import type { components } from '#lib/api/schema';
import { coverPath } from '#lib/data/artwork';
import { isNonnegativeInteger, isRecord, parseCount } from '#lib/data/guards';
import { isUuid } from '#lib/data/ids';

export type AlbumSummary = {
	id: string;
	title: string;
	ownerUserId: string;
	artist: string;
	trackCount: number;
	coverSrc?: string;
};

/** Checks an album sent by this app's own routes. */
export function isAlbumSummary(value: unknown): value is AlbumSummary {
	return (
		isRecord(value) &&
		isUuid(value.id) &&
		typeof value.title === 'string' &&
		typeof value.ownerUserId === 'string' &&
		typeof value.artist === 'string' &&
		typeof value.trackCount === 'number' &&
		(value.coverSrc === undefined || typeof value.coverSrc === 'string')
	);
}

export function toAlbumSummary(
	album: components['schemas']['AlbumResponse'],
	ownerName = ''
): AlbumSummary {
	if (
		!isUuid(album?.id) ||
		typeof album.title !== 'string' ||
		!album.title.trim() ||
		typeof album.ownerUserId !== 'string' ||
		!album.ownerUserId ||
		!isNonnegativeInteger(album.trackCount)
	) {
		throw new Error('Invalid album response.');
	}

	return {
		id: album.id,
		title: album.title,
		ownerUserId: album.ownerUserId,
		artist: ownerName,
		trackCount: parseCount(album.trackCount),
		coverSrc:
			album.smallImageKeyName || album.mediumImageKeyName || album.largeImageKeyName
				? coverPath({ kind: 'albums', id: album.id, size: 'medium' })
				: undefined
	};
}
