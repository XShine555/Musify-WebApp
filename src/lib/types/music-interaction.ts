import type { AlbumSummary } from '#lib/data/albums';
import type { QueueSection } from '#lib/data/queue';
import type { CatalogTrack } from '#lib/types/music';

/** What the context menu was opened on. */
export type MusicMenuItem =
	| {
			kind: 'track';
			track: CatalogTrack;
			/** The playlist the song is listed in, and whether the viewer may take it out. */
			playlist?: { id: string; canRemove: boolean };
			/** The queue row the menu was opened on. */
			queueEntry?: { id: string; section: QueueSection };
	  }
	| { kind: 'playlist'; id: string; name: string; trackCount?: number }
	| { kind: 'mix'; id: string; name: string; tracks: readonly CatalogTrack[] }
	| { kind: 'album'; album: AlbumSummary };

/** The songs a collection shows and the one chosen to play. */
export type CollectionPlayRequest = {
	tracks: readonly CatalogTrack[];
	index: number;
	/** A search inside the collection hides some of its songs. */
	isFiltered: boolean;
};

export type MusicMenuAction =
	'play' | 'favorite' | 'play-next' | 'queue' | 'remove-from-playlist' | 'remove-from-queue';
