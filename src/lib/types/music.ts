import type { components } from '#lib/api/schema';
import type { components as PlaybackComponents } from '#lib/api/playback-schema';

export interface PlaybackTrack {
	id: string;
	title: string;
	artist: string;
	coverSrc?: string;
}

export type PlaybackDevice = PlaybackComponents['schemas']['PlayBackDeviceResponse'];

export type PlaybackDeviceType = PlaybackDevice['type'];

export interface CatalogTrack extends PlaybackTrack {
	playbackAvailable?: boolean;
	durationSeconds: number;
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
	albumTitle?: string;
	createdAt?: string;
}

export interface MusicCollection {
	id: string;
	title: string;
	subtitle: string | null;
	coverSrc?: string;
	trackCount?: number;
}
