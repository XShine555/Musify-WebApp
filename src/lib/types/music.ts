import type { components } from '#lib/api/schema';

export interface PlaybackTrack {
	id: string;
	title: string;
	artist: string;
	coverSrc?: string;
}

export type PlaybackDevice = components['schemas']['PlayBackDeviceResponse'];

export type PlaybackDeviceType = PlaybackDevice['type'];

export type TrackAlbum = components['schemas']['TrackAlbumResponse'];

export interface CatalogTrack extends PlaybackTrack {
	playbackAvailable?: boolean;
	durationSeconds: number;
	/** Absent when the source of the song does not say which albums contain it. */
	albums?: TrackAlbum[];
	/** When the song entered the playlist or the favorites that list it. */
	addedAt?: string;
}

export type CoauthorStatus = Exclude<components['schemas']['CoAuthorStatus'], 'Unknown'>;

export interface TrackCoauthor {
	userId: string;
	name: string;
	status: CoauthorStatus;
}

export interface ManagedTrack extends CatalogTrack {
	ownerUserId: string;
	audioStatus: components['schemas']['ProcessingStatus'];
	genres: string[];
	isExplicit: boolean;
	coauthors: TrackCoauthor[];
	createdAt?: string;
}

export interface FeaturedPlaylist {
	id: string;
	name: string;
	ownerName: string;
	description: string | null;
	coverSrc?: string;
	trackCount: number;
	durationSeconds: number;
	mostPlayedTracks: CatalogTrack[];
}

export interface MusicCollection {
	id: string;
	title: string;
	subtitle: string | null;
	coverSrc?: string;
	trackCount?: number;
}
