import type { components } from '#lib/api/schema';
import { describeUploadFile, isUploadIntentId } from '#lib/data/upload';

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
		!isUploadIntentId(playlist.id) ||
		typeof playlist.name !== 'string' ||
		!playlist.name.trim() ||
		(playlist.description !== null && typeof playlist.description !== 'string') ||
		(playlist.visibility !== 'Private' && playlist.visibility !== 'Public') ||
		typeof playlist.updatedAt !== 'string' ||
		!Number.isFinite(Date.parse(playlist.updatedAt)) ||
		!Array.isArray(playlist.coverTrackIds) ||
		!playlist.coverTrackIds.every(isUploadIntentId)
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
			? `/api/playlists/${encodeURIComponent(playlist.id)}/cover?size=medium&revision=${encodeURIComponent(playlist.updatedAt)}`
			: undefined
	};
}

export function validatePlaylistMetadata(name: string, description: string | null) {
	if (!name.trim() || name.trim().length > 50) {
		throw new Error('A playlist name of up to 50 characters is required.');
	}
	if (description !== null && description.length > 256) {
		throw new Error('The description must not exceed 256 characters.');
	}
}

export function describePlaylistCover(file: Pick<File, 'name' | 'size'>) {
	const description = describeUploadFile(file, 'picture');

	if (!['jpg', 'jpeg', 'png'].includes(description.extension) || file.size > MAX_COVER_SIZE_BYTES) {
		throw new Error('Choose a JPEG or PNG cover of up to 10 MB.');
	}

	return description;
}

export function validateDescriptionChange(description: string | null, original: Playlist) {
	if (original.description?.trim() && !description?.trim()) {
		throw new Error('The API cannot clear an existing description yet.');
	}
}
