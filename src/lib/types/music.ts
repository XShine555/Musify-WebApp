import type { components } from '../api/schema';

export interface PlaybackTrack {
	id: string;
	title: string;
	artist: string;
	coverSrc?: string;
}

export interface CatalogTrack extends PlaybackTrack {
	playbackAvailable?: boolean;
	durationSeconds: number;
}

export interface ManagedTrack extends CatalogTrack {
	audioStatus: components['schemas']['ProcessingStatus'];
	genres: string[];
	albumTitle?: string;
}

export interface MusicCollection {
	id: string;
	title: string;
	subtitle: string | null;
	coverSrc?: string;
	trackCount?: number;
}
