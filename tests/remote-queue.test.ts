import { afterEach, describe, expect, it, vi } from 'vitest';

import { RemoteQueue, type QueueSnapshot } from '#lib/player/remote-queue';
import { createQueueSnapshot, EventSourceDouble } from '#tests/support/playback-doubles';

afterEach(() => {
	EventSourceDouble.reset();
	vi.unstubAllGlobals();
});

function describeSnapshot(changes: Record<string, unknown>): string {
	return JSON.stringify({ ...createQueueSnapshot(2), ...changes });
}

function describeState(changes: Record<string, unknown>): string {
	return describeSnapshot({ state: { ...createQueueSnapshot(2).state, ...changes } });
}

describe('Server queue synchronization', () => {
	it('advances the command version after a compact checkpoint response', async () => {
		vi.stubGlobal('EventSource', EventSourceDouble);
		const requests: { path: string; version: number }[] = [];
		const queue = new RemoteQueue({
			fetcher: async (input, init) => {
				if (!init?.body) {
					return Response.json(createQueueSnapshot(4));
				}

				const request = JSON.parse(String(init.body));
				const path = String(input);
				requests.push({ path, version: request.expectedVersion });
				if (path.endsWith('?checkpoint')) {
					return new Response(null, { status: 204 });
				}

				return Response.json(createQueueSnapshot(6));
			},
			onSnapshot: async () => {},
			onError: vi.fn()
		});

		try {
			expect(
				await queue.command({
					type: 'Checkpoint',
					expectedEntryId: 'entry',
					positionSeconds: 25,
					isPlaying: true
				})
			).toBe(true);
			expect(await queue.command({ type: 'Clear' })).toBe(true);
			expect(requests).toEqual([
				{ path: '/api/playback/queue?checkpoint', version: 4 },
				{ path: '/api/playback/queue', version: 5 }
			]);
		} finally {
			queue.dispose();
		}
	});

	it('forwards higher-version context changes over SSE to its application callback', async () => {
		vi.stubGlobal('EventSource', EventSourceDouble);
		const initial = createQueueSnapshot(1);
		initial.state.context = { type: 'Playlist', id: '11111111-1111-4111-8111-111111111111' };
		const applied: QueueSnapshot[] = [];
		const errors = vi.fn();
		const queue = new RemoteQueue({
			fetcher: async () => Response.json(initial),
			onSnapshot: async ({ snapshot: value }) => {
				applied.push(value);
			},
			onError: errors
		});

		await vi.waitFor(() => expect(queue.snapshot?.state.context).toEqual(initial.state.context));
		const updated = createQueueSnapshot(2);
		updated.state.context = { type: 'Favorites' };
		EventSourceDouble.latest.emit(updated);
		await vi.waitFor(() => expect(queue.snapshot?.state.context).toEqual(updated.state.context));

		expect(applied.map((item) => item.version)).toEqual([1, 2]);
		expect(errors).not.toHaveBeenCalled();
		queue.dispose();
	});

	it('retries a lost response with the same command ID and version', async () => {
		vi.stubGlobal('EventSource', EventSourceDouble);
		const requests: string[] = [];
		const applied: number[] = [];
		const queue = new RemoteQueue({
			fetcher: async (_input, init) => {
				if (!init?.body) {
					return Response.json(createQueueSnapshot(4));
				}

				requests.push(String(init.body));
				if (requests.length === 1) {
					throw new Error('Response lost after commit');
				}

				return Response.json(createQueueSnapshot(5));
			},
			onSnapshot: async ({ snapshot: value }) => {
				applied.push(Number(value.version));
			},
			onError: vi.fn()
		});
		expect(await queue.command({ type: 'Clear' })).toBe(true);
		expect(requests).toHaveLength(2);
		expect(requests[0]).toBe(requests[1]);
		expect(JSON.parse(requests[0]).expectedVersion).toBe(4);
		expect(applied).toEqual([4, 5]);
		queue.dispose();
		expect(EventSourceDouble.latest.closed).toBe(true);
	});

	it('reloads conflicts without replaying the stale mutation', async () => {
		vi.stubGlobal('EventSource', EventSourceDouble);
		let reads = 0;
		let mutations = 0;
		const errors = vi.fn();
		const queue = new RemoteQueue({
			fetcher: async (_input, init) => {
				if (!init?.body) {
					const current = createQueueSnapshot(++reads === 1 ? 2 : 7);
					current.state.currentEntryId = reads === 1 ? 'old-entry' : 'new-entry';

					return Response.json(current);
				}

				mutations++;

				return new Response(null, { status: 409 });
			},
			onSnapshot: async () => {},
			onError: errors
		});
		expect(await queue.command({ type: 'Next', expectedEntryId: 'old-entry' })).toBe(false);
		expect(mutations).toBe(1);
		expect(queue.snapshot?.version).toBe(7);
		expect(errors).toHaveBeenCalledOnce();
		queue.dispose();
	});

	it('serializes commands and ignores older or duplicate synchronization events', async () => {
		vi.stubGlobal('EventSource', EventSourceDouble);
		let version = 1;
		const applied: number[] = [];
		const expectedVersions: number[] = [];
		const queue = new RemoteQueue({
			fetcher: async (_input, init) => {
				if (init?.body) {
					expectedVersions.push(JSON.parse(String(init.body)).expectedVersion);
					version++;
				}

				return Response.json(createQueueSnapshot(version));
			},
			onSnapshot: async ({ snapshot: value }) => {
				applied.push(Number(value.version));
			},
			onError: vi.fn()
		});
		await Promise.all([
			queue.command({ type: 'Clear' }),
			queue.command({ type: 'Settings', changes: [{ type: 'Shuffle', shuffle: true }] })
		]);
		EventSourceDouble.latest.emit(createQueueSnapshot(2));
		EventSourceDouble.latest.emit(createQueueSnapshot(3));
		EventSourceDouble.latest.emit(createQueueSnapshot(4));
		await vi.waitFor(() => expect(queue.snapshot?.version).toBe(4));
		expect(expectedVersions).toEqual([1, 2]);
		expect(applied).toEqual([1, 2, 3, 4]);
		queue.dispose();
	});

	it('connects the event stream with its device ID and relays validated device lists', async () => {
		vi.stubGlobal('EventSource', EventSourceDouble);
		const deviceId = '11111111-1111-4111-8111-111111111111';
		const onDevices = vi.fn();
		const errors = vi.fn();
		const queue = new RemoteQueue({
			fetcher: async () => Response.json(createQueueSnapshot(1)),
			onSnapshot: async () => {},
			onError: errors,
			deviceId,
			onDevices
		});

		await vi.waitFor(() => expect(EventSourceDouble.latest.url).toContain(deviceId));
		expect(queue.deviceId).toBe(deviceId);
		expect(
			new URL(EventSourceDouble.latest.url, 'https://web.example.test').searchParams.get('deviceId')
		).toBe(deviceId);

		const devices = [
			{ id: deviceId, name: 'Chrome - Windows', type: 'Web', isActive: true },
			{ id: '22222222-2222-4222-8222-222222222222', name: 'Phone', type: 'Mobile', isActive: false }
		];
		EventSourceDouble.latest.emitDevices(JSON.stringify(devices));
		EventSourceDouble.latest.emitDevices('not json');
		EventSourceDouble.latest.emitDevices(JSON.stringify([{ id: 'invalid' }]));

		expect(onDevices).toHaveBeenCalledOnce();
		expect(onDevices).toHaveBeenCalledWith(devices);
		expect(errors).not.toHaveBeenCalled();
		queue.dispose();
	});

	it.each([
		['text that is not JSON', 'not json'],
		['no state', JSON.stringify({ version: 2 })],
		['a version that is not a number', describeSnapshot({ version: 'next' })],
		['songs that are not a list', describeSnapshot({ tracks: null })],
		['a missing playing flag', describeState({ isPlaying: undefined })],
		['an unknown repeat mode', describeState({ repeat: 'Queue' })],
		['a negative position', describeState({ positionSeconds: -1 })],
		['a context without its id', describeState({ context: { type: 'Album' } })],
		['a broken queue entry', describeState({ items: [{ id: 'entry' }] })]
	])('keeps the last good state when an event has %s', async (_description, data) => {
		vi.stubGlobal('EventSource', EventSourceDouble);
		const initial = createQueueSnapshot(1);
		const applied: number[] = [];
		const errors = vi.fn();
		const queue = new RemoteQueue({
			fetcher: async () => Response.json(initial),
			onSnapshot: ({ snapshot }) => {
				applied.push(Number(snapshot.version));
			},
			onError: errors
		});
		await vi.waitFor(() => expect(EventSourceDouble.opened).toHaveLength(1));

		EventSourceDouble.latest.emitText(data);

		await vi.waitFor(() => expect(errors).toHaveBeenCalledOnce());
		expect(queue.snapshot).toEqual(initial);

		EventSourceDouble.latest.emit(createQueueSnapshot(3));

		await vi.waitFor(() => expect(applied).toEqual([1, 3]));
		queue.dispose();
	});

	it('refuses a malformed answer to a command and keeps the last good state', async () => {
		vi.stubGlobal('EventSource', EventSourceDouble);
		const initial = createQueueSnapshot(1);
		const errors = vi.fn();
		const queue = new RemoteQueue({
			fetcher: async (_input, init) => Response.json(init?.body ? { version: 2 } : initial),
			onSnapshot: () => {},
			onError: errors
		});

		expect(await queue.command({ type: 'Clear' })).toBe(false);
		expect(queue.snapshot).toEqual(initial);
		expect(errors).toHaveBeenCalledOnce();
		queue.dispose();
	});

	it('reopens an event stream the browser gave up on, waiting longer after each failure', async () => {
		vi.stubGlobal('EventSource', EventSourceDouble);
		vi.useFakeTimers();
		const queue = new RemoteQueue({
			fetcher: async () => Response.json(createQueueSnapshot(1)),
			onSnapshot: async () => {},
			onError: vi.fn()
		});

		try {
			await vi.waitFor(() => expect(EventSourceDouble.opened).toHaveLength(1));

			// The browser is already reconnecting by itself.
			EventSourceDouble.latest.fail(0);
			await vi.advanceTimersByTimeAsync(60_000);
			expect(EventSourceDouble.opened).toHaveLength(1);

			EventSourceDouble.latest.fail(EventSourceDouble.CLOSED);
			await vi.advanceTimersByTimeAsync(3_000);
			expect(EventSourceDouble.opened).toHaveLength(2);

			EventSourceDouble.latest.fail(EventSourceDouble.CLOSED);
			await vi.advanceTimersByTimeAsync(3_000);
			expect(EventSourceDouble.opened).toHaveLength(2);
			await vi.advanceTimersByTimeAsync(3_000);
			expect(EventSourceDouble.opened).toHaveLength(3);

			EventSourceDouble.latest.onopen?.();
			EventSourceDouble.latest.fail(EventSourceDouble.CLOSED);
			await vi.advanceTimersByTimeAsync(3_000);
			expect(EventSourceDouble.opened).toHaveLength(4);

			EventSourceDouble.latest.fail(EventSourceDouble.CLOSED);
			queue.dispose();
			await vi.advanceTimersByTimeAsync(60_000);
			expect(EventSourceDouble.opened).toHaveLength(4);
		} finally {
			queue.dispose();
			vi.useRealTimers();
		}
	});

	it('keeps the same device ID in every command and generates distinct IDs without storage', async () => {
		vi.stubGlobal('EventSource', EventSourceDouble);
		const commandDevices: string[] = [];
		const fetcher: typeof fetch = async (_input, init) => {
			if (init?.body) {
				commandDevices.push(JSON.parse(String(init.body)).deviceId);
			}

			return Response.json(createQueueSnapshot(commandDevices.length + 1));
		};

		const first = new RemoteQueue({ fetcher, onSnapshot: async () => {}, onError: vi.fn() });
		const second = new RemoteQueue({ fetcher, onSnapshot: async () => {}, onError: vi.fn() });

		await first.command({ type: 'Clear' });
		await first.command({ type: 'Clear' });

		expect(first.deviceId).not.toBe(second.deviceId);
		expect(commandDevices).toEqual([first.deviceId, first.deviceId]);
		first.dispose();
		second.dispose();
	});
});
