import { PlaybackController } from '#lib/player/controller';
import type { CatalogTrack } from '#lib/types/music';

export class AnonymousPlaybackController extends PlaybackController {
	protected override tracksListening = false;

	override async playQueue(tracks: readonly CatalogTrack[], index = 0): Promise<void> {
		const track = tracks[index];
		if (track) {
			await this.playTrack(track, -1);
		}
	}

	override prepareQueue(): void {}
	playNext(_tracks: readonly CatalogTrack[]): void {}
	addToQueue(_tracks: readonly CatalogTrack[]): void {}
	async select(_index: number): Promise<void> {}
	async next(): Promise<void> {}
	async previous(): Promise<void> {}
	setRepeat(_isRepeating: boolean): void {}
	setShuffle(_isShuffling: boolean): void {}
	clearUpcoming(): void {}
	removeEntry(_entryId: string): void {}
	moveEntry(_entryId: string, _beforeEntryId: string | null): void {}
	async transferPlayback(_deviceId: string): Promise<void> {}
	protected onEnded(): void {}
}
