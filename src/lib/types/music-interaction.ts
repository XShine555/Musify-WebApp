import type { QueueSection } from '#lib/data/queue';
import type { CatalogTrack } from '#lib/types/music';

export type MusicContextMenuItem =
	| {
			kind: 'track';
			track: CatalogTrack;
			playlistId?: string;
			queueEntryId?: string;
			/** The section of the queue entry the menu was opened on. */
			queueSection?: QueueSection;
			canRemoveFromPlaylist?: boolean;
	  }
	| { kind: 'playlist'; id: string; name: string; trackCount: number | null; isOwned: boolean }
	| { kind: 'mix'; id: string; name: string; tracks: readonly CatalogTrack[] };

/** The songs a collection shows and the one chosen to play. */
export type CollectionPlayRequest = {
	tracks: readonly CatalogTrack[];
	index: number;
	/** A search inside the collection hides some of its songs. */
	isFiltered: boolean;
};

export type MusicContextMenuAction =
	| 'play'
	| 'favorite'
	| 'share'
	| 'play-next'
	| 'queue'
	| 'remove-from-playlist'
	| 'remove-from-queue';
