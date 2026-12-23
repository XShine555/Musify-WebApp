import { afterEach, describe, expect, it, vi } from 'vitest';

import { RemoteQueue, type QueueSnapshot } from '#lib/player/remote-queue';

class TestEvents {
	static readonly CLOSED = 2;
	static latest: TestEvents;
	static count = 0;
	readyState = 1;
	onopen: (() => void) | null = null;
	onerror: (() => void) | null = null;
	onmessage: ((event: { data: string }) => void) | null = null;
	closed = false;
	url: string;
	private listeners = new Map<string, ((event: { data: string }) => void)[]>();
	constructor(url: string) {
		this.url = url;
		TestEvents.latest = this;
		TestEvents.count += 1;
	}
	addEventListener(type: string, listener: (event: { data: string }) => void) {
		this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener]);
	}
	close() {
		this.closed = true;
	}
	emit(snapshot: QueueSnapshot) {
		this.onmessage?.({ data: JSON.stringify(snapshot) });
	}
	fail(readyState: number) {
		this.readyState = readyState;
		this.onerror?.();
	}
	emitDevices(payload: string) {
		for (const listener of this.listeners.get('devices') ?? []) {
			listener({ data: payload });
		}
	}
}

function snapshot(version: number): QueueSnapshot {
	return { version, state: { items: [], isPlaying: false }, tracks: [] };
}

afterEach(() => vi.unstubAllGlobals());

describe('Server queue synchronization', () => {
	it('advances the command version after a compact checkpoint response', async () => {
		vi.stubGlobal('EventSource', TestEvents);
		const requests: { path: string; version: number }[] = [];
		const queue = new RemoteQueue({
			fetcher: async (input, init) => {
				if (!init?.body) {
					return Response.json(snapshot(4));
				}

				const request = JSON.parse(String(init.body));
				const path = String(input);
				requests.push({ path, version: request.expectedVersion });
				if (path.endsWith('?checkpoint')) {
					return new Response(null, { status: 204 });
				}

				return Response.json(snapshot(6));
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
		vi.stubGlobal('EventSource', TestEvents);
		const initial = snapshot(1);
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
		const updated = snapshot(2);
		updated.state.context = { type: 'Favorites' };
		TestEvents.latest.emit(updated);
		await vi.waitFor(() => expect(queue.snapshot?.state.context).toEqual(updated.state.context));

		expect(applied.map((item) => item.version)).toEqual([1, 2]);
		expect(errors).not.toHaveBeenCalled();
		queue.dispose();
	});

	it('retries a lost response with the same command ID and version', async () => {
		vi.stubGlobal('EventSource', TestEvents);
		const requests: string[] = [];
		const applied: number[] = [];
		const queue = new RemoteQueue({
			fetcher: async (_input, init) => {
				if (!init?.body) {
					return Response.json(snapshot(4));
				}

				requests.push(String(init.body));
				if (requests.length === 1) {
					throw new Error('Response lost after commit');
				}

				return Response.json(snapshot(5));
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
		expect(TestEvents.latest.closed).toBe(true);
	});

	it('reloads conflicts without replaying the stale mutation', async () => {
		vi.stubGlobal('EventSource', TestEvents);
		let reads = 0;
		let mutations = 0;
		const errors = vi.fn();
		const queue = new RemoteQueue({
			fetcher: async (_input, init) => {
				if (!init?.body) {
					const current = snapshot(++reads === 1 ? 2 : 7);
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
		vi.stubGlobal('EventSource', TestEvents);
		let version = 1;
		const applied: number[] = [];
		const expectedVersions: number[] = [];
		const queue = new RemoteQueue({
			fetcher: async (_input, init) => {
				if (init?.body) {
					expectedVersions.push(JSON.parse(String(init.body)).expectedVersion);
					version++;
				}

				return Response.json(snapshot(version));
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
		TestEvents.latest.emit(snapshot(2));
		TestEvents.latest.emit(snapshot(3));
		TestEvents.latest.emit(snapshot(4));
		await vi.waitFor(() => expect(queue.snapshot?.version).toBe(4));
		expect(expectedVersions).toEqual([1, 2]);
		expect(applied).toEqual([1, 2, 3, 4]);
		queue.dispose();
	});

	it('connects the event stream with its device ID and relays validated device lists', async () => {
		vi.stubGlobal('EventSource', TestEvents);
		const deviceId = '11111111-1111-4111-8111-111111111111';
		const onDevices = vi.fn();
		const errors = vi.fn();
		const queue = new RemoteQueue({
			fetcher: async () => Response.json(snapshot(1)),
			onSnapshot: async () => {},
			onError: errors,
			deviceId,
			onDevices
		});

		await vi.waitFor(() => expect(TestEvents.latest.url).toContain(deviceId));
		expect(queue.deviceId).toBe(deviceId);
		expect(
			new URL(TestEvents.latest.url, 'https://web.example.test').searchParams.get('deviceId')
		).toBe(deviceId);

		const devices = [
			{ id: deviceId, name: 'Chrome - Windows', type: 'Web', isActive: true },
			{ id: '22222222-2222-4222-8222-222222222222', name: 'Phone', type: 'Mobile', isActive: false }
		];
		TestEvents.latest.emitDevices(JSON.stringify(devices));
		TestEvents.latest.emitDevices('not json');
		TestEvents.latest.emitDevices(JSON.stringify([{ id: 'invalid' }]));

		expect(onDevices).toHaveBeenCalledOnce();
		expect(onDevices).toHaveBeenCalledWith(devices);
		expect(errors).not.toHaveBeenCalled();
		queue.dispose();
	});

	it('reopens an event stream the browser gave up on, waiting longer after each failure', async () => {
		vi.stubGlobal('EventSource', TestEvents);
		vi.useFakeTimers();
		TestEvents.count = 0;
		const queue = new RemoteQueue({
			fetcher: async () => Response.json(snapshot(1)),
			onSnapshot: async () => {},
			onError: vi.fn()
		});

		try {
			await vi.waitFor(() => expect(TestEvents.count).toBe(1));

			// The browser is already reconnecting by itself.
			TestEvents.latest.fail(0);
			await vi.advanceTimersByTimeAsync(60_000);
			expect(TestEvents.count).toBe(1);

			TestEvents.latest.fail(TestEvents.CLOSED);
			await vi.advanceTimersByTimeAsync(3_000);
			expect(TestEvents.count).toBe(2);

			TestEvents.latest.fail(TestEvents.CLOSED);
			await vi.advanceTimersByTimeAsync(3_000);
			expect(TestEvents.count).toBe(2);
			await vi.advanceTimersByTimeAsync(3_000);
			expect(TestEvents.count).toBe(3);

			TestEvents.latest.onopen?.();
			TestEvents.latest.fail(TestEvents.CLOSED);
			await vi.advanceTimersByTimeAsync(3_000);
			expect(TestEvents.count).toBe(4);

			TestEvents.latest.fail(TestEvents.CLOSED);
			queue.dispose();
			await vi.advanceTimersByTimeAsync(60_000);
			expect(TestEvents.count).toBe(4);
		} finally {
			queue.dispose();
			vi.useRealTimers();
		}
	});

	it('keeps the same device ID in every command and generates distinct IDs without storage', async () => {
		vi.stubGlobal('EventSource', TestEvents);
		const commandDevices: string[] = [];
		const fetcher: typeof fetch = async (_input, init) => {
			if (init?.body) {
				commandDevices.push(JSON.parse(String(init.body)).deviceId);
			}

			return Response.json(snapshot(commandDevices.length + 1));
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
