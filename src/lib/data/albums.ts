import type { components } from '#lib/api/schema.d.ts';
import { isUploadIntentId } from '#lib/data/upload';

export type AlbumCard = {
	id: string;
	title: string;
	ownerUserId: string;
	artist: string;
	trackCount: number;
	coverSrc?: string;
};

export function toAlbumCard(
	album: components['schemas']['AlbumApplicationResponse'],
	ownerName = ''
): AlbumCard {
	if (
		!isUploadIntentId(album?.id) ||
		typeof album.title !== 'string' ||
		!album.title.trim() ||
		typeof album.ownerUserId !== 'string' ||
		!album.ownerUserId ||
		(typeof album.trackCount !== 'number' && typeof album.trackCount !== 'string') ||
		!String(album.trackCount).trim() ||
		!Number.isSafeInteger(Number(album.trackCount)) ||
		Number(album.trackCount) < 0
	) {
		throw new Error('Invalid album response.');
	}

	return {
		id: album.id,
		title: album.title,
		ownerUserId: album.ownerUserId,
		artist: ownerName,
		trackCount: Number(album.trackCount),
		coverSrc:
			album.smallImageKeyName || album.mediumImageKeyName || album.largeImageKeyName
				? '/api/albums/' + encodeURIComponent(album.id) + '/cover?size=medium'
				: undefined
	};
}
