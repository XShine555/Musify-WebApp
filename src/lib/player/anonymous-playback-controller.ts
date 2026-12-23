import { PlaybackController } from '#lib/player/controller.svelte.ts';
import type { QueueContext } from '#lib/player/remote-queue';
import type { CatalogTrack } from '#lib/types/music';

export class AnonymousPlaybackController extends PlaybackController {
	protected override tracksListening = false;

	override async playQueue(tracks: readonly CatalogTrack[], index = 0): Promise<void> {
		const track = tracks[index];
		if (track) {
			await this.playTrack(track, -1);
		}
	}

	override async playContext(
		_context: QueueContext,
		tracks: readonly CatalogTrack[],
		index: number
	): Promise<void> {
		await this.playQueue(tracks, index);
	}

	override prepareQueue(): void {}
}
