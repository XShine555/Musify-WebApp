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
}
