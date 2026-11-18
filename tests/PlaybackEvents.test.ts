import { afterEach, describe, expect, it, vi } from 'vitest';

const DEVICE_ID = '11111111-1111-4111-8111-111111111111';
const CHROME_WINDOWS_USER_AGENT =
	'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';

const relay = vi.hoisted(() => ({
	handlers: new Map<string, (value?: unknown) => void>(),
	reconnected: null as (() => void) | null,
	calls: [] as string[],
	start: vi.fn(async () => {}),
	stop: vi.fn(async () => {
		relay.calls.push('stop');
	}),
	invoke: vi.fn(async (method: string, ..._arguments: unknown[]) => {
		relay.calls.push(method);
	})
}));
vi.mock('@microsoft/signalr', () => ({
	LogLevel: { Warning: 3 },
	HubConnectionBuilder: class {
		withUrl() {
			return this;
		}
		withAutomaticReconnect() {
			return this;
		}
		configureLogging() {
			return this;
		}
		build() {
			return {
				start: relay.start,
				stop: relay.stop,
				invoke: relay.invoke,
				on: (name: string, callback: (value?: unknown) => void) =>
					relay.handlers.set(name, callback),
				onreconnected: (callback: () => void) => {
					relay.reconnected = callback;
				},
				onclose: () => {}
			};
		}
	}
}));
vi.mock('#lib/server/config', () => ({ getApiBaseUrl: () => 'https://api.example.test' }));
import { GET } from '#routes/api/playback/events/+server.ts';

const devices = [{ id: DEVICE_ID, name: 'Chrome - Windows', type: 'Web', isActive: false }];
const snapshotAtVersionTwo = {
	version: 2,
	state: {
		items: [],
		isPlaying: false,
		positionSeconds: 30,
		positionRevision: 2,
		repeat: 'Track',
		shuffle: true
	},
	tracks: []
};

function createFetcher() {
	return vi.fn(async (input: RequestInfo | URL) =>
		String(input).endsWith('/PlayBack/Devices')
			? Response.json(devices)
			: Response.json(snapshotAtVersionTwo)
	);
}

function openRelay(
	options: {
		deviceId?: string | null;
		abort?: AbortController;
		expiresInSeconds?: number;
		fetcher?: ReturnType<typeof createFetcher>;
	} = {}
) {
	const { deviceId = DEVICE_ID, abort = new AbortController(), expiresInSeconds = 3600 } = options;
	const fetcher = options.fetcher ?? createFetcher();
	const query = deviceId === null ? '' : `?deviceId=${deviceId}`;

	return {
		abort,
		fetcher,
		response: GET({
			locals: {
				user: { sub: 'user' },
				accessToken: 'private-test-token',
				accessTokenExpiresAt: Date.now() / 1000 + expiresInSeconds
			},
			request: new Request(`https://web.example.test/api/playback/events${query}`, {
				signal: abort.signal,
				headers: { 'user-agent': CHROME_WINDOWS_USER_AGENT }
			}),
			fetch: fetcher
		} as unknown as Parameters<typeof GET>[0])
	};
}

async function openReader(
	response: Promise<Response>
): Promise<ReadableStreamDefaultReader<Uint8Array>> {
	const { body } = await response;

	if (!body) {
		throw new Error('The playback relay response has no body.');
	}

	return body.getReader();
}

async function readUntil(
	reader: ReadableStreamDefaultReader<Uint8Array>,
	expected: string
): Promise<string> {
	const decode = new TextDecoder();
	let received = '';

	while (!received.includes(expected)) {
		const chunk = await reader.read();

		if (chunk.done) {
			break;
		}

		received += decode.decode(chunk.value);
	}

	return received;
}

afterEach(() => {
	relay.handlers.clear();
	relay.reconnected = null;
	relay.calls.length = 0;
	vi.clearAllMocks();
	vi.useRealTimers();
});

describe('Playback event relay', () => {
	it('relays pause, seek and repeat snapshots from SignalR into authenticated SSE', async () => {
		const { response, fetcher } = openRelay();
		const reader = await openReader(response);

		try {
			expect(await readUntil(reader, 'retry: 3000')).toContain('retry: 3000');
			relay.handlers.get('QueueSnapshot')?.({ ...snapshotAtVersionTwo, version: 1 });
			expect(await readUntil(reader, 'id: 1')).toContain('id: 1');
			relay.handlers.get('QueueChanged')?.(2);
			const event = await readUntil(reader, 'id: 2');
			expect(event).toContain('"isPlaying":false');
			expect(event).toContain('"positionRevision":2');
			expect(event).toContain('"repeat":"Track"');
			expect(event).not.toContain('private-test-token');
			expect(fetcher.mock.calls.map(([url]) => String(url))).toContain(
				'https://api.example.test/PlayBack/Queue'
			);
		} finally {
			await reader.cancel();
		}

		await vi.waitFor(() => expect(relay.stop).toHaveBeenCalledOnce());
	});

	it.each([null, 'not-a-uuid', '11111111-1111-4111-8111-11111111111g'])(
		'rejects a missing or invalid device ID (%s)',
		async (deviceId) => {
			await expect(openRelay({ deviceId }).response).rejects.toMatchObject({ status: 400 });

			expect(relay.start).not.toHaveBeenCalled();
		}
	);

	it('registers the browser as a named web device and publishes the device list', async () => {
		const { response } = openRelay();
		const reader = await openReader(response);

		try {
			const event = await readUntil(reader, 'event: devices');

			expect(relay.invoke).toHaveBeenCalledWith('RegisterDevice', {
				deviceId: DEVICE_ID,
				name: 'Chrome - Windows',
				type: 'Web'
			});
			expect(event).toContain(`event: devices\ndata: ${JSON.stringify(devices)}`);
			expect(event).not.toContain('private-test-token');
		} finally {
			await reader.cancel();
		}
	});

	it('refreshes the device list when the hub announces a device change', async () => {
		const { response, fetcher } = openRelay();
		const reader = await openReader(response);

		try {
			await readUntil(reader, 'event: devices');
			const requestsBefore = fetcher.mock.calls.length;
			const changedDevices = [{ ...devices[0], isActive: true }];
			fetcher.mockImplementationOnce(async () => Response.json(changedDevices));

			relay.handlers.get('DevicesChanged')?.();

			const event = await readUntil(reader, 'isActive":true');
			expect(event).toContain(`event: devices\ndata: ${JSON.stringify(changedDevices)}`);
			expect(fetcher.mock.calls.length).toBe(requestsBefore + 1);
		} finally {
			await reader.cancel();
		}
	});

	it('sends presence heartbeats on the relay timer and registers again when one is rejected', async () => {
		vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'setTimeout', 'clearTimeout'] });
		const { response } = openRelay();
		const reader = await openReader(response);

		try {
			await readUntil(reader, 'event: devices');
			relay.invoke.mockClear();

			await vi.advanceTimersByTimeAsync(15_000);
			expect(relay.invoke).toHaveBeenCalledWith('Heartbeat', DEVICE_ID);
			expect(relay.invoke).not.toHaveBeenCalledWith('RegisterDevice', expect.anything());

			relay.invoke.mockImplementationOnce(async () => {
				throw new Error('The device is not registered.');
			});
			await vi.advanceTimersByTimeAsync(15_000);
			expect(relay.invoke).toHaveBeenCalledWith('RegisterDevice', expect.anything());
		} finally {
			await reader.cancel();
		}
	});

	it('registers again after an automatic reconnect', async () => {
		const { response } = openRelay();
		const reader = await openReader(response);

		try {
			await readUntil(reader, 'event: devices');
			relay.invoke.mockClear();

			relay.reconnected?.();

			await vi.waitFor(() =>
				expect(relay.invoke).toHaveBeenCalledWith('RegisterDevice', expect.anything())
			);
			await readUntil(reader, 'event: devices');
		} finally {
			await reader.cancel();
		}
	});

	it('unregisters the device before stopping when the browser aborts the request', async () => {
		const { response, abort } = openRelay();
		const reader = await openReader(response);

		await readUntil(reader, 'event: devices');
		abort.abort();

		await vi.waitFor(() => expect(relay.stop).toHaveBeenCalledOnce());
		expect(relay.calls.indexOf('UnregisterDevice')).toBeGreaterThan(-1);
		expect(relay.calls.indexOf('UnregisterDevice')).toBeLessThan(relay.calls.indexOf('stop'));
		expect(relay.invoke).toHaveBeenCalledWith('UnregisterDevice', DEVICE_ID);
	});

	it('keeps the device registered when the stream closes for token renewal', async () => {
		vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'setTimeout', 'clearTimeout'] });
		const { response } = openRelay({ expiresInSeconds: 1 });
		const reader = await openReader(response);

		await readUntil(reader, 'event: devices');
		await vi.advanceTimersByTimeAsync(1_000);

		expect((await reader.read()).done).toBe(true);
		await vi.waitFor(() => expect(relay.stop).toHaveBeenCalledOnce());
		expect(relay.invoke).not.toHaveBeenCalledWith('UnregisterDevice', expect.anything());
	});

	it('does not unregister a device that a newer relay has already taken over', async () => {
		const first = openRelay();
		const firstReader = await openReader(first.response);
		await readUntil(firstReader, 'event: devices');
		const second = openRelay();
		const secondReader = await openReader(second.response);

		try {
			await readUntil(secondReader, 'event: devices');
			first.abort.abort();
			await vi.waitFor(() => expect(relay.stop).toHaveBeenCalledOnce());

			expect(relay.invoke).not.toHaveBeenCalledWith('UnregisterDevice', expect.anything());

			second.abort.abort();
			await vi.waitFor(() => expect(relay.stop).toHaveBeenCalledTimes(2));
			expect(relay.invoke).toHaveBeenCalledWith('UnregisterDevice', DEVICE_ID);
		} finally {
			await secondReader.cancel();
		}
	});
});
