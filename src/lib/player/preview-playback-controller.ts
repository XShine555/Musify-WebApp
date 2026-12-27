import { PlaybackController } from '#lib/player/controller.svelte.ts';
import type { QueueSection } from '#lib/data/queue';
import type { QueueContext } from '#lib/player/remote-queue';
import type { CatalogTrack, PlaybackDevice } from '#lib/types/music';

const ILLUSTRATIVE_AUTOPLAY_COUNT = 2;

/** What the player of the development demo shows when it opens. */
export type DemoPlayback = {
	track: CatalogTrack;
	positionSeconds: number;
	volume: number;
	devices: readonly PlaybackDevice[];
	thisDeviceId: string;
};

/**
 * The player of the development demo: choosing a song shows it with its queue, but nothing sounds
 * and no command leaves the browser.
 */
export class PreviewPlaybackController extends PlaybackController {
	override readonly supportsQueue = true;
	override readonly playsAudio = false;

	async playQueue(tracks: readonly CatalogTrack[], index = 0): Promise<void> {
		this.prepareQueue(tracks, index);
	}

	override async playContext(
		_context: QueueContext,
		tracks: readonly CatalogTrack[],
		index: number
	): Promise<void> {
		this.prepareQueue(tracks, index);
	}

	override async resume(): Promise<void> {}

	override async next(): Promise<void> {
		this.move(1);
	}

	override async previous(): Promise<void> {
		this.move(-1);
	}

	override async selectEntry(entryId: string): Promise<void> {
		const index = this.state.entryIds.indexOf(entryId);

		if (index >= 0) {
			this.prepareQueue(this.state.queue, index);
		}
	}

	private move(offset: number): void {
		const { queue, currentIndex } = this.state;

		if (queue.length) {
			this.prepareQueue(queue, (currentIndex + offset + queue.length) % queue.length);
		}
	}

	// Illustrative entries get local ids so the queue can be reordered in the browser.
	override prepareQueue(tracks: readonly CatalogTrack[], index = 0, positionSeconds = 0): void {
		super.prepareQueue(tracks, index, positionSeconds);
		this.update({
			entryIds: this.state.queue.map((_track, position) => `preview-${position}`),
			sections: this.state.queue.map((_track, position) => this.illustrateSection(position))
		});
	}

	private illustrateSection(position: number): QueueSection {
		const { queue, currentIndex } = this.state;
		const upcomingCount = queue.length - currentIndex - 1;

		if (upcomingCount <= ILLUSTRATIVE_AUTOPLAY_COUNT + 1) {
			return 'Context';
		}

		if (position === currentIndex + 1) {
			return 'Manual';
		}

		return position >= queue.length - ILLUSTRATIVE_AUTOPLAY_COUNT ? 'Autoplay' : 'Context';
	}

	override moveEntry(entryId: string, beforeEntryId: string | null): void {
		const entries = this.state.entryIds.map((id, position) => ({
			id,
			track: this.state.queue[position],
			section: this.state.sections[position]
		}));
		const moved = entries.find((entry) => entry.id === entryId);
		if (!moved || entryId === beforeEntryId) {
			return;
		}

		const reordered = entries.filter((entry) => entry !== moved);
		const destination = reordered.findIndex((entry) => entry.id === beforeEntryId);
		reordered.splice(destination < 0 ? reordered.length : destination, 0, moved);

		this.update({
			entryIds: reordered.map((entry) => entry.id),
			queue: reordered.map((entry) => entry.track),
			sections: reordered.map((entry) => entry.section)
		});
	}

	/** Shows the sample session the demo opens with. */
	showSession({ track, positionSeconds, devices, thisDeviceId }: DemoPlayback): void {
		this.prepareQueue([track], 0, positionSeconds);
		this.update({ devices, thisDeviceId, activeDeviceId: thisDeviceId });
	}

	// Switching devices only changes the illustrative selection; no command leaves the browser.
	override async transferPlayback(deviceId: string): Promise<void> {
		if (!this.state.devices.some((device) => device.id === deviceId)) {
			return;
		}

		const devices = this.state.devices.map((device) => ({
			...device,
			isActive: device.id === deviceId
		}));
		this.update({ devices, activeDeviceId: deviceId });
	}

	override setRepeat(isRepeating: boolean): void {
		this.update({ isRepeating });
	}

	override setShuffle(isShuffling: boolean): void {
		this.update({ isShuffling });
	}
}
