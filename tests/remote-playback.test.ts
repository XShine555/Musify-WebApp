import { afterEach, describe, expect, it, vi } from 'vitest';

import { RemotePlaybackController } from '#lib/player/remote-playback-controller';
import type { QueueOperation, QueueSnapshot } from '#lib/player/remote-queue';
import { AudioDouble, EventSourceDouble } from '#tests/support/playback-doubles';

function broadcast(
	snapshot: QueueSnapshot,
	recipients: readonly EventSourceDouble[] = EventSourceDouble.connected
) {
	recipients.forEach((stream) => stream.emit(snapshot));
}

function broadcastDevices(devices: unknown) {
	EventSourceDouble.connected.forEach((stream) => stream.emitDevices(JSON.stringify(devices)));
}

afterEach(() => {
	EventSourceDouble.reset();
	vi.unstubAllGlobals();
});

// A shared authoritative API double delivers the same SSE snapshots to independent clients.
class SharedQueue {
	snapshot: QueueSnapshot = {
		version: 1,
		state: {
			items: ['one', 'two', 'three'].map((id, index) => ({
				id,
				trackId: 'track',
				sourceItemId: null,
				originalOrder: index,
				origin: 'Selection',
				isPriority: false,
				section: 'Context'
			})),
			currentEntryId: 'one',
			activeDeviceId: null,
			positionSeconds: 20,
			positionRevision: 0,
			isPlaying: false,
			repeat: 'Off',
			shuffle: false,
			context: { type: 'Album', id: 'album' },
			updatedAt: null
		},
		tracks: [
			{ id: 'track', title: 'Track', artist: 'Artist', artistUserId: '1', durationSeconds: 120 }
		],
		contextTitle: 'Blue'
	};
	operations: QueueOperation[] = [];
	onlineDeviceIds = new Set<string>();
	streams = 0;
	isOffline = false;
	fetcher: typeof fetch = async (input, init) => {
		if (this.isOffline) {
			throw new TypeError('fetch failed');
		}

		if (String(input).endsWith('/stream')) {
			this.streams++;

			return Response.json({
				manifestUrl: 'https://media.example/audio.m4a',
				ticket: 'test-ticket',
				expiresInSeconds: 3600
			});
		}

		if (!init?.body) {
			return Response.json(this.snapshot);
		}

		const command = JSON.parse(String(init.body));
		if (Number(command.expectedVersion) !== Number(this.snapshot.version)) {
			return new Response(null, { status: 409 });
		}

		const op: QueueOperation = command.operation;
		this.operations.push(op);
		const state = structuredClone(this.snapshot.state);
		switch (op.type) {
			case 'TakeOver':
				state.activeDeviceId = command.deviceId;
				state.isPlaying = false;
				break;
			case 'Transfer':
				if (!this.onlineDeviceIds.has(op.targetDeviceId)) {
					this.operations.pop();

					return new Response(null, { status: 409 });
				}

				if (state.activeDeviceId !== op.targetDeviceId) {
					state.positionRevision = Number(state.positionRevision) + 1;
				}

				state.activeDeviceId = op.targetDeviceId;
				break;
			case 'SetPlaying':
				state.isPlaying = op.isPlaying;
				break;
			case 'Checkpoint':
				state.positionSeconds = op.positionSeconds;
				state.isPlaying = op.isPlaying;
				break;
			case 'Seek':
				state.positionSeconds = op.positionSeconds;
				state.positionRevision = Number(state.positionRevision) + 1;
				break;
			case 'Settings':
				for (const change of op.changes) {
					if (change.type === 'Repeat') {
						state.repeat = change.repeat;
					} else {
						state.shuffle = change.shuffle;
					}
				}

				break;
			case 'Next': {
				const items = requireValue(state.items, 'queue items');
				const i = items.findIndex((e) => e.id === state.currentEntryId);
				state.currentEntryId = items[Math.min(i + 1, items.length - 1)].id;
				state.positionSeconds = 0;
				state.positionRevision = Number(state.positionRevision) + 1;
				break;
			}

			case 'Previous': {
				const items = requireValue(state.items, 'queue items');
				const i = items.findIndex((e) => e.id === state.currentEntryId);
				state.currentEntryId = items[Math.max(i - 1, 0)].id;
				state.positionSeconds = 0;
				state.positionRevision = Number(state.positionRevision) + 1;
				break;
			}

			case 'Start':
				state.context = op.context;
				break;
			case 'Insert':
				break;
			case 'Select':
				state.currentEntryId = op.entryId;
				state.isPlaying = true;
				if (!state.activeDeviceId || !this.onlineDeviceIds.has(state.activeDeviceId)) {
					state.activeDeviceId = command.deviceId;
				}

				state.positionSeconds = 0;
				state.positionRevision = Number(state.positionRevision) + 1;
				break;
			case 'Ended':
				state.positionSeconds = 0;
				state.positionRevision = Number(state.positionRevision) + 1;
				break;
			case 'Clear': {
				const items = requireValue(state.items, 'queue items');
				state.items = items.slice(0, items.findIndex((e) => e.id === state.currentEntryId) + 1);
				break;
			}

			case 'Remove':
				state.items = requireValue(state.items, 'queue items').filter((e) => e.id !== op.entryId);
				break;
			case 'MoveToEnd': {
				const items = requireValue(state.items, 'queue items');
				const item = requireValue(
					items.find((e) => e.id === op.entryId),
					'queue entry'
				);
				state.items = items.filter((e) => e.id !== op.entryId);
				state.items.push(item);
				break;
			}

			case 'Move': {
				const items = requireValue(state.items, 'queue items');
				const item = requireValue(
					items.find((e) => e.id === op.entryId),
					'queue entry'
				);
				state.items = items.filter((e) => e.id !== op.entryId);
				state.items.splice(
					state.items.findIndex((e) => e.id === op.beforeEntryId),
					0,
					item
				);
				break;
			}

			default:
				throw new Error('Unexpected test operation.');
		}

		if (state.isPlaying !== this.snapshot.state.isPlaying) {
			state.positionRevision = Number(state.positionRevision) + 1;
		}

		this.snapshot = { ...this.snapshot, version: Number(this.snapshot.version) + 1, state };
		const snapshot = structuredClone(this.snapshot);
		// Capture the recipients now so a late timer cannot leak into a later test's clients.
		const recipients = EventSourceDouble.connected;
		setTimeout(() => broadcast(snapshot, recipients), 0);

		return Response.json(snapshot);
	};
	async client() {
		const audio = new AudioDouble();
		const player = new RemotePlaybackController(audio, this.fetcher);
		await vi.waitFor(() => expect(player.state.currentIndex).toBe(0));

		return {
			audio,
			player,
			get state() {
				return { ...player.state, positionSeconds: player.positionSeconds };
			},
			get deviceId() {
				return requireValue(player.state.thisDeviceId, 'device id');
			}
		};
	}
}

function requireValue<T>(value: T | null | undefined, description: string): T {
	if (value === null || value === undefined) {
		throw new Error(`The test double has no ${description}.`);
	}

	return value;
}

async function setup() {
	vi.stubGlobal('EventSource', EventSourceDouble);
	const server = new SharedQueue();
	const owner = await server.client();
	await owner.player.resume();
	await vi.waitFor(() => expect(owner.audio.paused).toBe(false));
	const remote = await server.client();
	server.onlineDeviceIds = new Set([owner.deviceId, remote.deviceId]);

	return {
		server,
		owner,
		remote,
		async dispose() {
			await owner.player.dispose();
			await remote.player.dispose();
		}
	};
}

describe('Playback controls across tabs and SSE', () => {
	it('pauses from an observing tab and resumes on the original device without taking over', async () => {
		const c = await setup();
		try {
			expect(c.remote.state.isPlaying).toBe(true);
			expect(c.remote.audio.paused).toBe(true);
			const device = c.server.snapshot.state.activeDeviceId;
			c.remote.player.pause();
			await vi.waitFor(() => expect(c.owner.audio.paused).toBe(true));
			expect(c.server.snapshot.state.isPlaying).toBe(false);
			expect(c.server.snapshot.state.activeDeviceId).toBe(device);
			await c.remote.player.resume();
			await vi.waitFor(() => expect(c.owner.audio.paused).toBe(false));
			expect(c.remote.audio.paused).toBe(true);
			expect(c.remote.state.isPlaying).toBe(true);
			expect(c.server.operations.filter((op) => op.type === 'TakeOver')).toHaveLength(1);
		} finally {
			await c.dispose();
		}
	});
	it('applies remote seek/repeat/shuffle and leaves the audio stream running for settings updates', async () => {
		const c = await setup();
		try {
			c.owner.audio.currentTime = 40;
			c.owner.audio.dispatchEvent(new Event('timeupdate'));
			const streams = c.server.streams;
			c.remote.player.setRepeat(true);
			await vi.waitFor(() => expect(c.owner.state.isRepeating).toBe(true));
			c.remote.player.setShuffle(true);
			await vi.waitFor(() => expect(c.owner.state.isShuffling).toBe(true));
			expect(c.owner.audio.currentTime).toBe(40);
			expect(c.server.streams).toBe(streams);
			c.remote.player.seek(80);
			await vi.waitFor(() => expect(c.owner.audio.currentTime).toBe(80));
			expect(c.remote.state.positionSeconds).toBe(80);
			expect(c.remote.audio.src).toBe('');
		} finally {
			await c.dispose();
		}
	});
	it('restarts the same occurrence on SSE and ignores ordinary progress when applying newer settings', async () => {
		const c = await setup();
		try {
			c.owner.audio.currentTime = 110;
			c.owner.audio.dispatchEvent(new Event('timeupdate'));
			c.server.snapshot = {
				...c.server.snapshot,
				version: Number(c.server.snapshot.version) + 1,
				state: {
					...c.server.snapshot.state,
					positionSeconds: 0,
					positionRevision: 50,
					repeat: 'Track'
				}
			};
			broadcast(c.server.snapshot);
			await vi.waitFor(() => expect(c.owner.audio.currentTime).toBe(0));
			c.owner.audio.currentTime = 7;
			c.server.snapshot = {
				...c.server.snapshot,
				version: Number(c.server.snapshot.version) + 1,
				state: { ...c.server.snapshot.state, positionSeconds: 4, shuffle: true }
			};
			broadcast(c.server.snapshot);
			await vi.waitFor(() => expect(c.owner.state.isShuffling).toBe(true));
			expect(c.owner.audio.currentTime).toBe(7);
		} finally {
			await c.dispose();
		}
	});
	it('transfers a playing session to this device, starting audio at the session position', async () => {
		const c = await setup();
		try {
			const previousDevice = c.server.snapshot.state.activeDeviceId;
			const streams = c.server.streams;
			expect(c.remote.state.isPlaying).toBe(true);
			expect(c.remote.audio.src).toBe('');

			await c.remote.player.transferPlayback(c.remote.deviceId);

			await vi.waitFor(() => expect(c.remote.audio.paused).toBe(false));
			await vi.waitFor(() => expect(c.owner.audio.paused).toBe(true));
			expect(c.server.snapshot.state.activeDeviceId).toBe(c.remote.state.thisDeviceId);
			expect(c.server.snapshot.state.activeDeviceId).not.toBe(previousDevice);
			expect(c.server.snapshot.state.isPlaying).toBe(true);
			expect(c.server.operations.filter((op) => op.type === 'TakeOver')).toHaveLength(1);
			expect(c.server.streams).toBe(streams + 1);
			expect(c.remote.audio.src).toContain('audio.m4a');
			expect(c.remote.audio.currentTime).toBe(Number(c.server.snapshot.state.positionSeconds));
			expect(c.owner.state.isPlaying).toBe(true);
			expect(c.owner.state.activeDeviceId).toBe(c.remote.state.thisDeviceId);
		} finally {
			await c.dispose();
		}
	});

	it('reports a paused session when the owning tab reloads while the session was playing', async () => {
		vi.stubGlobal('EventSource', EventSourceDouble);
		const server = new SharedQueue();
		const deviceId = '11111111-1111-4111-8111-111111111111';
		server.snapshot.state.activeDeviceId = deviceId;
		server.snapshot.state.isPlaying = true;
		const audio = new AudioDouble();
		const player = new RemotePlaybackController(audio, server.fetcher, deviceId);

		try {
			await vi.waitFor(() => expect(server.snapshot.state.isPlaying).toBe(false));
			expect(server.operations).toEqual([
				{ type: 'Checkpoint', expectedEntryId: 'one', positionSeconds: 20, isPlaying: false }
			]);
			expect(server.snapshot.state.activeDeviceId).toBe(deviceId);
			expect(audio.paused).toBe(true);
			expect(server.streams).toBe(0);
		} finally {
			await player.dispose();
		}
	});

	it('keeps a paused session paused when it is transferred to this device', async () => {
		const c = await setup();
		try {
			c.remote.player.pause();
			await vi.waitFor(() => expect(c.owner.audio.paused).toBe(true));
			const streams = c.server.streams;

			await c.remote.player.transferPlayback(c.remote.deviceId);

			await vi.waitFor(() =>
				expect(c.remote.state.activeDeviceId).toBe(c.remote.state.thisDeviceId)
			);
			expect(c.server.snapshot.state.activeDeviceId).toBe(c.remote.state.thisDeviceId);
			expect(c.remote.audio.paused).toBe(true);
			expect(c.remote.state.isPlaying).toBe(false);
			expect(c.server.snapshot.state.isPlaying).toBe(false);
			expect(c.server.streams).toBe(streams);
		} finally {
			await c.dispose();
		}
	});

	it('pauses the previous owner without starting audio when playback moves to a third device', async () => {
		const c = await setup();
		try {
			const thirdDevice = '33333333-3333-4333-8333-333333333333';
			c.server.onlineDeviceIds.add(thirdDevice);

			await c.remote.player.transferPlayback(thirdDevice);

			await vi.waitFor(() => expect(c.owner.audio.paused).toBe(true));
			expect(c.owner.audio.src).toBe('');
			expect(c.remote.audio.paused).toBe(true);
			expect(c.server.snapshot.state.activeDeviceId).toBe(thirdDevice);
			expect(c.server.snapshot.state.isPlaying).toBe(true);
			expect(c.remote.state.isPlaying).toBe(true);
		} finally {
			await c.dispose();
		}
	});

	it('does not send a transfer for the device that already owns playback', async () => {
		const c = await setup();
		try {
			await c.owner.player.transferPlayback(c.owner.deviceId);

			expect(c.server.operations.filter((op) => op.type === 'Transfer')).toHaveLength(0);
		} finally {
			await c.dispose();
		}
	});

	it('reports an unavailable target as a playback error and keeps the current owner', async () => {
		const c = await setup();
		try {
			await c.remote.player.transferPlayback('44444444-4444-4444-8444-444444444444');

			await vi.waitFor(() => expect(c.remote.state.error).toBe('playback'));
			expect(c.owner.audio.paused).toBe(false);
			expect(c.server.snapshot.state.activeDeviceId).toBe(c.owner.state.thisDeviceId);
		} finally {
			await c.dispose();
		}
	});

	it('reports a paused session when autoplay is blocked on the new owner', async () => {
		const c = await setup();
		try {
			c.remote.audio.play = async () => {
				throw new DOMException('Autoplay was blocked.', 'NotAllowedError');
			};

			await c.remote.player.transferPlayback(c.remote.deviceId);

			await vi.waitFor(() => expect(c.server.snapshot.state.isPlaying).toBe(false));
			expect(c.server.snapshot.state.activeDeviceId).toBe(c.remote.state.thisDeviceId);
			await vi.waitFor(() => expect(c.owner.state.isPlaying).toBe(false));
			expect(c.remote.state.error).toBe('playback');
		} finally {
			await c.dispose();
		}
	});

	it('plays again after an audio error with a new stream from where the song stopped', async () => {
		const c = await setup();
		try {
			const streams = c.server.streams;
			c.owner.audio.playUntil(40);

			c.owner.audio.fail();

			await vi.waitFor(() => expect(c.server.snapshot.state.isPlaying).toBe(false));
			expect(c.server.snapshot.state.positionSeconds).toBe(40);
			await vi.waitFor(() => expect(c.remote.state.isPlaying).toBe(false));
			expect(c.owner.state.error).toBe('audio');

			await c.owner.player.resume();

			await vi.waitFor(() => expect(c.owner.audio.paused).toBe(false));
			expect(c.server.streams).toBe(streams + 1);
			expect(c.owner.audio.currentTime).toBe(40);
			expect(c.owner.state).toMatchObject({ error: null, isPlaying: true, positionSeconds: 40 });
			expect(c.server.snapshot.state.isPlaying).toBe(true);
		} finally {
			await c.dispose();
		}
	});

	it('requests another stream each time the audio fails again and never saves position 0', async () => {
		const c = await setup();
		try {
			const streams = c.server.streams;
			c.owner.audio.playUntil(40);

			for (const attempt of [1, 2, 3]) {
				c.owner.audio.fail();
				await vi.waitFor(() => expect(c.server.snapshot.state.isPlaying).toBe(false));
				await c.owner.player.resume();
				await vi.waitFor(() => expect(c.owner.state.isPlaying).toBe(true));

				expect(c.server.streams).toBe(streams + attempt);
			}

			expect(
				c.server.operations.flatMap((op) => (op.type === 'Checkpoint' ? [op.positionSeconds] : []))
			).toEqual([40, 40, 40]);
		} finally {
			await c.dispose();
		}
	});

	it('keeps the position when the new stream is refused after an audio error', async () => {
		const c = await setup();
		try {
			c.owner.audio.playUntil(40);
			c.owner.audio.fail();
			await vi.waitFor(() => expect(c.server.snapshot.state.isPlaying).toBe(false));
			c.owner.audio.rejectPlay = true;

			await c.owner.player.resume();

			await vi.waitFor(() => expect(c.owner.state.error).toBe('playback'));
			await vi.waitFor(() => expect(c.server.snapshot.state.isPlaying).toBe(false));
			expect(c.server.snapshot.state.positionSeconds).toBe(40);
			expect(c.owner.state.positionSeconds).toBe(40);
		} finally {
			await c.dispose();
		}
	});

	it('continues from the local position when the failure could not be saved', async () => {
		const c = await setup();
		try {
			c.owner.audio.playUntil(40);
			c.server.isOffline = true;
			c.owner.audio.fail();
			await vi.waitFor(() => expect(c.owner.state.error).toBe('playback'));
			c.server.isOffline = false;
			const streams = c.server.streams;

			await c.owner.player.resume();

			await vi.waitFor(() => expect(c.owner.audio.paused).toBe(false));
			expect(c.server.streams).toBe(streams + 1);
			expect(c.owner.audio.currentTime).toBe(40);
		} finally {
			await c.dispose();
		}
	});

	it('saves the position of the owning tab every 15 seconds while it plays', async () => {
		vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
		const c = await setup();
		const readCheckpoints = () => c.server.operations.filter((op) => op.type === 'Checkpoint');
		try {
			c.owner.audio.playUntil(14);
			vi.advanceTimersByTime(14_999);
			expect(readCheckpoints()).toEqual([]);

			vi.advanceTimersByTime(1);
			await vi.waitFor(() =>
				expect(readCheckpoints()).toEqual([
					{ type: 'Checkpoint', expectedEntryId: 'one', positionSeconds: 14, isPlaying: true }
				])
			);

			c.owner.audio.playUntil(29);
			vi.advanceTimersByTime(15_000);
			await vi.waitFor(() => expect(readCheckpoints()).toHaveLength(2));
			expect(c.server.snapshot.state.positionSeconds).toBe(29);

			c.owner.player.pause();
			await vi.waitFor(() => expect(readCheckpoints()).toHaveLength(3));
			vi.advanceTimersByTime(60_000);
			await c.owner.player.seek(50);
			expect(readCheckpoints()).toHaveLength(3);
		} finally {
			await c.dispose();
			vi.useRealTimers();
		}
	});

	it('exposes the online device list and the active and local device IDs', async () => {
		const c = await setup();
		try {
			const devices = [
				{ id: c.owner.deviceId, name: 'Owner', type: 'Web', isActive: true },
				{ id: c.remote.deviceId, name: 'Remote', type: 'Web', isActive: false }
			];

			broadcastDevices(devices);

			await vi.waitFor(() => expect(c.remote.state.devices).toEqual(devices));
			expect(c.owner.state.devices).toEqual(devices);
			expect(c.remote.state.activeDeviceId).toBe(c.owner.state.thisDeviceId);
			expect(c.remote.state.thisDeviceId).not.toBe(c.owner.state.thisDeviceId);
		} finally {
			await c.dispose();
		}
	});

	it('claims playback on resume when the active device is no longer online', async () => {
		const c = await setup();
		try {
			broadcastDevices([{ id: c.remote.deviceId, name: 'Remote', type: 'Web', isActive: false }]);
			await vi.waitFor(() => expect(c.remote.state.devices).toHaveLength(1));
			c.remote.player.pause();
			await vi.waitFor(() => expect(c.server.snapshot.state.isPlaying).toBe(false));

			await c.remote.player.resume();

			await vi.waitFor(() => expect(c.remote.audio.paused).toBe(false));
			expect(c.server.snapshot.state.activeDeviceId).toBe(c.remote.state.thisDeviceId);
			expect(c.server.operations.filter((op) => op.type === 'TakeOver')).toHaveLength(2);
		} finally {
			await c.dispose();
		}
	});

	it('does not claim playback on resume while the active device is online', async () => {
		const c = await setup();
		try {
			broadcastDevices([
				{ id: c.owner.deviceId, name: 'Owner', type: 'Web', isActive: true },
				{ id: c.remote.deviceId, name: 'Remote', type: 'Web', isActive: false }
			]);
			await vi.waitFor(() => expect(c.remote.state.devices).toHaveLength(2));
			c.remote.player.pause();
			await vi.waitFor(() => expect(c.server.snapshot.state.isPlaying).toBe(false));

			await c.remote.player.resume();

			await vi.waitFor(() => expect(c.owner.audio.paused).toBe(false));
			expect(c.remote.audio.paused).toBe(true);
			expect(c.server.operations.filter((op) => op.type === 'TakeOver')).toHaveLength(1);
		} finally {
			await c.dispose();
		}
	});

	it('loops the current track after Ended and propagates the reset to the observing tab', async () => {
		const c = await setup();
		try {
			c.remote.player.setRepeat(true);
			await vi.waitFor(() => expect(c.owner.state.isRepeating).toBe(true));
			c.owner.audio.currentTime = 120;
			c.owner.audio.dispatchEvent(new Event('ended'));
			await vi.waitFor(() =>
				expect(c.server.operations.some((op) => op.type === 'Ended')).toBe(true)
			);
			await vi.waitFor(() => expect(c.owner.audio.currentTime).toBe(0));
			expect(c.owner.audio.paused).toBe(false);
			expect(c.owner.state.entryIds[c.owner.state.currentIndex]).toBe('one');
			await vi.waitFor(() => expect(c.remote.state.positionSeconds).toBe(0));
			expect(c.remote.state.isPlaying).toBe(true);
		} finally {
			await c.dispose();
		}
	});

	it('retries Next after a progress-only conflict without stealing the audio device', async () => {
		const c = await setup();
		try {
			const device = c.server.snapshot.state.activeDeviceId;
			c.server.snapshot = { ...c.server.snapshot, version: Number(c.server.snapshot.version) + 1 };
			await c.remote.player.next();
			await vi.waitFor(() => expect(c.owner.state.currentIndex).toBe(1));
			expect(c.server.snapshot.state.activeDeviceId).toBe(device);
			expect(c.server.operations.filter((op) => op.type === 'Next')).toHaveLength(1);
		} finally {
			await c.dispose();
		}
	});

	it('uses occurrence IDs for remote navigation, reordering, removal and clearing duplicate tracks', async () => {
		const c = await setup();
		try {
			c.remote.player.moveEntry('three', 'two');
			await vi.waitFor(() => expect(c.owner.state.entryIds).toEqual(['one', 'three', 'two']));
			c.remote.player.moveEntry('three', null);
			await vi.waitFor(() => expect(c.owner.state.entryIds).toEqual(['one', 'two', 'three']));
			await c.remote.player.next();
			await vi.waitFor(() => expect(c.owner.state.currentIndex).toBe(1));
			await c.remote.player.previous();
			await vi.waitFor(() => expect(c.owner.state.currentIndex).toBe(0));
			c.remote.player.removeEntry('three');
			await vi.waitFor(() => expect(c.owner.state.entryIds).toEqual(['one', 'two']));
			c.remote.player.clearUpcoming();
			await vi.waitFor(() => expect(c.owner.state.entryIds).toEqual(['one']));
			expect(c.remote.audio.paused).toBe(true);
		} finally {
			await c.dispose();
		}
	});
	it('retries a remote pause once after a silent owner checkpoint advances the version', async () => {
		const c = await setup();
		try {
			c.server.snapshot = { ...c.server.snapshot, version: Number(c.server.snapshot.version) + 1 };
			c.remote.player.pause();
			await vi.waitFor(() => expect(c.owner.audio.paused).toBe(true));
			expect(c.server.snapshot.state.isPlaying).toBe(false);
			expect(
				c.server.operations.filter((op) => op.type === 'SetPlaying' && !op.isPlaying)
			).toHaveLength(1);
		} finally {
			await c.dispose();
		}
	});

	it('jumps to the pressed song of the queue and plays it', async () => {
		const c = await setup();
		try {
			await c.owner.player.selectEntry('three');

			expect(c.server.operations.at(-1)).toEqual({ type: 'Select', entryId: 'three' });
			expect(c.owner.state.currentIndex).toBe(2);
			await vi.waitFor(() => expect(c.owner.state.isPlaying).toBe(true));
		} finally {
			await c.dispose();
		}
	});

	it('exposes the sections and the context of the queue', async () => {
		const c = await setup();
		try {
			c.server.snapshot.state.items[2].section = 'Autoplay';
			c.remote.player.setShuffle(true);

			await vi.waitFor(() =>
				expect(c.owner.state.sections).toEqual(['Context', 'Context', 'Autoplay'])
			);
			expect(c.owner.state.context).toEqual({ type: 'Album', title: 'Blue' });
		} finally {
			await c.dispose();
		}
	});

	it('sends collections as their own context instead of a list of songs', async () => {
		const c = await setup();
		const song = { id: 'track', title: 'Track', artist: 'Artist', durationSeconds: 120 };
		c.server.operations = [];
		try {
			await c.owner.player.playContext({ type: 'Album', id: 'album' }, [song], 0);
			await c.owner.player.playContext(
				{ type: 'Album', id: 'album' },
				[{ ...song, playbackAvailable: false }],
				0
			);
			await expect(c.owner.player.playCollection({ type: 'Mix', id: 'mix' })).resolves.toBe(true);
			await expect(
				c.owner.player.queueCollection({ type: 'Playlist', id: 'list' }, 'End')
			).resolves.toBe(true);

			expect(c.server.operations.filter((operation) => operation.type !== 'Checkpoint')).toEqual([
				{
					type: 'Start',
					context: { type: 'Album', id: 'album' },
					start: { type: 'Track', trackId: 'track' },
					shuffle: false
				},
				{
					type: 'Start',
					context: { type: 'Mix', id: 'mix' },
					start: { type: 'Beginning' },
					shuffle: false
				},
				{ type: 'Insert', context: { type: 'Playlist', id: 'list' }, placement: 'End' }
			]);
		} finally {
			await c.dispose();
		}
	});
});
