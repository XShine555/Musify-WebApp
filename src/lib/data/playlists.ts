import type { components } from '#lib/api/schema';
import { coverPath } from '#lib/data/artwork';
import { isUuid } from '#lib/data/ids';
import {
	MAX_DESCRIPTION_LENGTH_CHARACTERS,
	MAX_PLAYLIST_NAME_LENGTH_CHARACTERS
} from '#lib/data/limits';
import { describeUploadFile, type UploadFileDescription } from '#lib/data/upload';

type ApiPlaylist = components['schemas']['PlayListApplicationResponse'];
export type Playlist = Pick<
	ApiPlaylist,
	'id' | 'name' | 'description' | 'visibility' | 'updatedAt'
> & {
	coverSrc?: string;
};
export type PlaylistSummary = Playlist & { trackCount: number };
export type PlaylistDraft = Pick<Playlist, 'name' | 'description' | 'visibility'> & {
	cover: File | null;
};

const MAX_COVER_SIZE_BYTES = 10 * 1024 * 1024;

export function parsePlaylist(value: unknown): Playlist {
	if (!value || typeof value !== 'object') {
		throw new Error('Invalid playlist response.');
	}

	const playlist = value as Partial<ApiPlaylist>;

	if (
		!isUuid(playlist.id) ||
		typeof playlist.name !== 'string' ||
		!playlist.name.trim() ||
		(playlist.description !== null && typeof playlist.description !== 'string') ||
		(playlist.visibility !== 'Private' && playlist.visibility !== 'Public') ||
		typeof playlist.updatedAt !== 'string' ||
		!Number.isFinite(Date.parse(playlist.updatedAt)) ||
		!Array.isArray(playlist.coverTrackIds) ||
		!playlist.coverTrackIds.every(isUuid)
	) {
		throw new Error('Invalid playlist response.');
	}

	const hasCover = Boolean(
		playlist.smallImageKeyName ||
		playlist.mediumImageKeyName ||
		playlist.largeImageKeyName ||
		playlist.coverTrackIds.length
	);

	return {
		id: playlist.id,
		name: playlist.name,
		description: playlist.description,
		visibility: playlist.visibility as Playlist['visibility'],
		updatedAt: playlist.updatedAt,
		coverSrc: hasCover
			? coverPath({
					kind: 'playlists',
					id: playlist.id,
					size: 'medium',
					revision: playlist.updatedAt
				})
			: undefined
	};
}

export function validatePlaylistMetadata(name: string, description: string | null): void {
	if (!name.trim() || name.trim().length > MAX_PLAYLIST_NAME_LENGTH_CHARACTERS) {
		throw new Error(
			`A playlist name of up to ${MAX_PLAYLIST_NAME_LENGTH_CHARACTERS} characters is required.`
		);
	}

	if (description !== null && description.length > MAX_DESCRIPTION_LENGTH_CHARACTERS) {
		throw new Error(
			`The description must not exceed ${MAX_DESCRIPTION_LENGTH_CHARACTERS} characters.`
		);
	}
}

export function describeCollectionCover(file: Pick<File, 'name' | 'size'>): UploadFileDescription {
	const description = describeUploadFile(file, 'picture');

	if (!['jpg', 'jpeg', 'png'].includes(description.extension) || file.size > MAX_COVER_SIZE_BYTES) {
		throw new Error('Choose a JPEG or PNG cover of up to 10 MB.');
	}

	return description;
}
