import { PlaybackController } from '#lib/player/controller';
import type { CatalogTrack, PlaybackDevice } from '#lib/types/music';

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

	// Illustrative entries get local ids so the queue can be reordered in the browser.
	override prepareQueue(tracks: readonly CatalogTrack[], index = 0, positionSeconds = 0): void {
		super.prepareQueue(tracks, index, positionSeconds);
		this.update({ entryIds: this.state.queue.map((_track, position) => `preview-${position}`) });
	}

	moveEntry(entryId: string, beforeEntryId: string | null): void {
		const entries = this.state.entryIds.map((id, position) => ({
			id,
			track: this.state.queue[position]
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
			queue: reordered.map((entry) => entry.track)
		});
	}

	prepareDevices(devices: readonly PlaybackDevice[], thisDeviceId: string): void {
		if (!devices.some((device) => device.id === thisDeviceId)) {
			return;
		}

		this.update({ devices, thisDeviceId, activeDeviceId: thisDeviceId });
	}

	// Switching devices only changes the illustrative selection; no command leaves the browser.
	async transferPlayback(deviceId: string): Promise<void> {
		if (!this.state.devices.some((device) => device.id === deviceId)) {
			return;
		}

		const devices = this.state.devices.map((device) => ({
			...device,
			isActive: device.id === deviceId
		}));
		this.update({ devices, activeDeviceId: deviceId });
	}

	setRepeat(isRepeating: boolean): void {
		this.update({ isRepeating });
	}

	setShuffle(isShuffling: boolean): void {
		this.update({ isShuffling });
	}
}
