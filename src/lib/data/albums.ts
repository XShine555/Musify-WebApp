import type { components } from '#lib/api/schema';
import { coverPath } from '#lib/data/artwork';
import {
	createGuard,
	isNonnegativeNumber,
	isOptional,
	isString,
	isText,
	parseCount,
	requireValid
} from '#lib/data/guards';
import { isUuid } from '#lib/data/ids';

export type AlbumSummary = {
	id: string;
	title: string;
	ownerUserId: string;
	artist: string;
	trackCount: number;
	coverSrc?: string;
};

export const isAlbumSummary = createGuard<AlbumSummary>({
	id: isUuid,
	title: isText,
	ownerUserId: isText,
	artist: isString,
	trackCount: isNonnegativeNumber,
	coverSrc: isOptional(isString)
});

export function toAlbumSummary(
	album: components['schemas']['AlbumResponse'],
	ownerName = ''
): AlbumSummary {
	const hasCover = Boolean(
		album.smallImageKeyName || album.mediumImageKeyName || album.largeImageKeyName
	);

	return requireValid(
		isAlbumSummary,
		{
			id: album.id,
			title: album.title,
			ownerUserId: album.ownerUserId,
			artist: ownerName,
			trackCount: parseCount(album.trackCount),
			coverSrc: hasCover ? coverPath({ kind: 'albums', id: album.id, size: 'medium' }) : undefined
		},
		'album'
	);
}
