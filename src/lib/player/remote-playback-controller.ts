import { PlaybackController, type PlaybackAudio } from '#lib/player/controller';
import {
	RemoteQueue,
	type QueueContext,
	type QueueOperation,
	type QueueSnapshot
} from '#lib/player/remote-queue';
import type { CatalogTrack, PlaybackDevice } from '#lib/types/music';

const CHECKPOINT_INTERVAL_MS = 15_000;

function contextFor(tracks: readonly CatalogTrack[]): QueueContext {
	if (tracks.length === 1) {
		return { type: 'Track', id: tracks[0].id };
	}

	return { type: 'Selection', trackIds: tracks.map((track) => track.id) };
}

export class RemotePlaybackController extends PlaybackController {
	private readonly remote: RemoteQueue;
	private readonly checkpointTimer: ReturnType<typeof setInterval>;
	private entryIds: readonly string[] = [];
	private currentEntryId: string | null = null;
	private checkpointPending = false;
	private positionRevision = 0;
	private wasOwner = false;
	// Unknown until the relay publishes the first device list.
	private onlineDevices: readonly PlaybackDevice[] | null = null;

	constructor(audio: PlaybackAudio, fetcher: typeof fetch, deviceId?: string) {
		super(audio, fetcher);
		this.remote = new RemoteQueue(
			fetcher,
			(snapshot, restore, restart, operation) =>
				this.applySnapshot(snapshot, restore, restart, operation),
			() => this.update({ error: 'playback' }),
			{
				deviceId,
				onDevices: (devices) => {
					this.onlineDevices = devices;
					this.update({ devices });
				}
			}
		);
		this.update({ thisDeviceId: this.remote.deviceId });
		this.checkpointTimer = setInterval(() => this.checkpoint(), CHECKPOINT_INTERVAL_MS);
	}

	private get ownsPlayback(): boolean {
		return this.remote.snapshot?.state.activeDeviceId === this.remote.deviceId;
	}

	private applySnapshot(
		snapshot: QueueSnapshot,
		restore: boolean,
		restart: boolean,
		operation?: QueueOperation
	): void {
		const tracksById = new Map(snapshot.tracks.map((track) => [track.id, track]));
		const tracks: CatalogTrack[] = [];
		const entryIds: string[] = [];

		for (const entry of snapshot.state.items ?? []) {
			const track = tracksById.get(entry.trackId);
			if (!track) {
				continue;
			}

			entryIds.push(entry.id);
			tracks.push({
				id: track.id,
				title: track.title,
				artist: track.artist,
				durationSeconds: Number(track.durationSeconds),
				coverSrc: `/api/tracks/${encodeURIComponent(track.id)}/cover?size=medium`
			});
		}

		const currentEntryId = snapshot.state.currentEntryId ?? null;
		const index = currentEntryId === null ? -1 : entryIds.indexOf(currentEntryId);
		const position = Number(snapshot.state.positionSeconds ?? 0);
		const isOwner = snapshot.state.activeDeviceId === this.remote.deviceId;
		const gainedOwnership = isOwner && !this.wasOwner;
		this.wasOwner = isOwner;
		const entryChanged = currentEntryId !== this.currentEntryId;
		const positionRevision = Number(snapshot.state.positionRevision ?? 0);
		const positionChanged = positionRevision !== this.positionRevision;
		this.positionRevision = positionRevision;
		this.entryIds = entryIds;
		this.currentEntryId = currentEntryId;

		if (
			restore ||
			!isOwner ||
			entryChanged ||
			index < 0 ||
			restart ||
			gainedOwnership ||
			(positionChanged && this.state.isLoading)
		) {
			this.prepareEntries(tracks, index, position);
		} else {
			// Refused autoplay leaves the session paused; keep its error until playback is requested again.
			const retainedError =
				this.state.error === 'playback' && snapshot.state.isPlaying !== true ? 'playback' : null;
			this.update({ queue: tracks, currentIndex: index, error: retainedError });
		}

		this.update({
			entryIds,
			activeDeviceId: snapshot.state.activeDeviceId ?? null,
			isRepeating: snapshot.state.repeat === 'Track',
			isShuffling: snapshot.state.shuffle === true
		});

		if ((positionChanged || operation?.type === 'Seek') && index >= 0 && isOwner) {
			super.seek(position);
		}

		if (restore || !isOwner || index < 0 || !snapshot.state.isPlaying) {
			if (this.state.isPlaying || this.state.isLoading) {
				super.pause();
			}

			if (index >= 0) {
				this.update({
					positionSeconds: position,
					isPlaying: !isOwner && snapshot.state.isPlaying === true
				});
			}

			// A reloaded owner restores paused: correct the session so other clients do not show playback.
			if (restore && isOwner && currentEntryId !== null && snapshot.state.isPlaying === true) {
				void this.remote.command({
					type: 'Checkpoint',
					expectedEntryId: currentEntryId,
					positionSeconds: position,
					isPlaying: false
				});
			}

			return;
		}

		if (
			entryChanged ||
			restart ||
			gainedOwnership ||
			(!this.state.isPlaying && !this.state.isLoading)
		) {
			void super.resume();
		}
	}

	override async playQueue(tracks: readonly CatalogTrack[], index = 0): Promise<void> {
		const track = tracks[index];
		if (!track || track.playbackAvailable === false) {
			return;
		}

		const playableTracks = tracks.filter((item) => item.playbackAvailable !== false);
		await this.remote.command({
			type: 'Start',
			context: contextFor(playableTracks),
			start: { type: 'Track', trackId: track.id },
			shuffle: this.state.isShuffling
		});
	}

	override playNext(tracks: readonly CatalogTrack[]): void {
		this.insertRemote(tracks, 'Next');
	}

	override addToQueue(tracks: readonly CatalogTrack[]): void {
		this.insertRemote(tracks, 'End');
	}

	private insertRemote(tracks: readonly CatalogTrack[], placement: 'Next' | 'End'): void {
		const playableTracks = tracks.filter((track) => track.playbackAvailable !== false);
		if (playableTracks.length > 0) {
			void this.remote.command({ type: 'Insert', context: contextFor(playableTracks), placement });
		}
	}

	override async select(index: number): Promise<void> {
		const entryId = this.entryIds[index];
		if (entryId) {
			await this.remote.command({ type: 'Select', entryId });
		}
	}

	override async resume(): Promise<void> {
		const entryId = this.currentEntryId;
		if (!entryId) {
			return;
		}

		if (this.needsOwnership() && !(await this.remote.command({ type: 'TakeOver' }))) {
			return;
		}

		await this.remote.command({ type: 'SetPlaying', expectedEntryId: entryId, isPlaying: true });
	}

	// Resuming claims the session when nobody owns it or when its owner is known to be offline.
	private needsOwnership(): boolean {
		const activeDeviceId = this.remote.snapshot?.state.activeDeviceId ?? null;

		if (activeDeviceId === this.remote.deviceId) {
			return false;
		}

		if (activeDeviceId === null) {
			return true;
		}

		return (
			this.onlineDevices !== null &&
			!this.onlineDevices.some((device) => device.id === activeDeviceId)
		);
	}

	override async transferPlayback(deviceId: string): Promise<void> {
		const activeDeviceId = this.remote.snapshot?.state.activeDeviceId ?? null;

		if (!this.currentEntryId || activeDeviceId === deviceId) {
			return;
		}

		await this.remote.command({ type: 'Transfer', targetDeviceId: deviceId });
	}

	override pause(): void {
		const entryId = this.currentEntryId;
		if (!entryId) {
			return;
		}

		if (this.ownsPlayback) {
			super.pause();
			void this.remote.command({
				type: 'Checkpoint',
				expectedEntryId: entryId,
				positionSeconds: this.state.positionSeconds,
				isPlaying: false
			});
		} else {
			void this.remote.command({ type: 'SetPlaying', expectedEntryId: entryId, isPlaying: false });
		}
	}

	override clearUpcoming(): void {
		void this.remote.command({ type: 'Clear' });
	}

	override removeEntry(entryId: string): void {
		void this.remote.command({ type: 'Remove', entryId });
	}

	override moveEntry(entryId: string, beforeEntryId: string | null): void {
		if (beforeEntryId === null) {
			void this.remote.command({ type: 'MoveToEnd', entryId });
		} else {
			void this.remote.command({ type: 'Move', entryId, beforeEntryId });
		}
	}

	override async next(): Promise<void> {
		if (this.currentEntryId) {
			await this.remote.command({ type: 'Next', expectedEntryId: this.currentEntryId });
		}
	}

	override async previous(): Promise<void> {
		await this.remote.command({ type: 'Previous' });
	}

	override seek(positionSeconds: number): void {
		if (this.currentEntryId && Number.isFinite(positionSeconds) && positionSeconds >= 0) {
			void this.remote.command({
				type: 'Seek',
				expectedEntryId: this.currentEntryId,
				positionSeconds
			});
		}
	}

	override setRepeat(isRepeating: boolean): void {
		void this.remote.command({
			type: 'Settings',
			changes: [{ type: 'Repeat', repeat: isRepeating ? 'Track' : 'Off' }]
		});
	}

	override setShuffle(isShuffling: boolean): void {
		void this.remote.command({
			type: 'Settings',
			changes: [{ type: 'Shuffle', shuffle: isShuffling }]
		});
	}

	protected override onPlaybackBlocked(): void {
		const entryId = this.currentEntryId;

		if (!entryId || !this.ownsPlayback || this.remote.snapshot?.state.isPlaying !== true) {
			return;
		}

		// Autoplay was refused: tell the other clients that nothing is actually playing.
		void this.remote.command({
			type: 'Checkpoint',
			expectedEntryId: entryId,
			positionSeconds: this.state.positionSeconds,
			isPlaying: false
		});
	}

	protected override onEnded(): void {
		if (this.currentEntryId && this.ownsPlayback) {
			void this.remote.command({ type: 'Ended', expectedEntryId: this.currentEntryId });
		}
	}

	checkpoint(): void {
		if (
			!this.currentEntryId ||
			!this.ownsPlayback ||
			!this.state.isPlaying ||
			this.checkpointPending
		) {
			return;
		}

		this.checkpointPending = true;
		void this.remote
			.command({
				type: 'Checkpoint',
				expectedEntryId: this.currentEntryId,
				positionSeconds: this.state.positionSeconds,
				isPlaying: true
			})
			.finally(() => {
				this.checkpointPending = false;
			});
	}

	override async dispose(): Promise<boolean> {
		clearInterval(this.checkpointTimer);
		this.remote.dispose();

		return super.dispose();
	}
}
