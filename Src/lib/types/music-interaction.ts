import type { CatalogTrack } from '#lib/types/music';

export type MusicContextMenuItem =
	| {
			kind: 'track';
			track: CatalogTrack;
			playlistId?: string;
			queueEntryId?: string;
			canRemoveFromPlaylist?: boolean;
	  }
	| { kind: 'playlist'; id: string; name: string; trackCount: number | null; isOwned: boolean }
	| { kind: 'mix'; id: string; name: string; tracks: readonly CatalogTrack[] };

export type MusicContextMenuAction =
	| 'play'
	| 'favorite'
	| 'share'
	| 'play-next'
	| 'queue'
	| 'remove-from-playlist'
	| 'remove-from-queue';
