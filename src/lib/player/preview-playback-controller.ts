import { PlaybackController } from '#lib/player/controller';
import type { CatalogTrack } from '#lib/types/music';

// The development preview can display queue state but never starts audio or sends commands.
export class PreviewPlaybackController extends PlaybackController {
	async playQueue(_tracks: readonly CatalogTrack[], _index = 0): Promise<void> {}
	playNext(_tracks: readonly CatalogTrack[]): void {}
	addToQueue(_tracks: readonly CatalogTrack[]): void {}
	async select(_index: number): Promise<void> {}
	async resume(): Promise<void> {}
	async next(): Promise<void> {}
	async previous(): Promise<void> {}
	protected onEnded(): void {}
	clearUpcoming(): void {}
	removeEntry(_entryId: string): void {}
	moveEntry(_entryId: string, _beforeEntryId: string | null): void {}
	async transferPlayback(_deviceId: string): Promise<void> {}

	setRepeat(isRepeating: boolean): void {
		this.update({ isRepeating });
	}

	setShuffle(isShuffling: boolean): void {
		this.update({ isShuffling });
	}
}
