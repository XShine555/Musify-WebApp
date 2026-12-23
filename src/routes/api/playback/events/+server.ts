import { HubConnectionBuilder, LogLevel } from '@microsoft/signalr';
import { error } from '@sveltejs/kit';

import type { RequestHandler } from '#route-types/api/playback/events';
import type { components } from '#lib/api/playback-schema';
import { describeDevice } from '#lib/data/device-name';
import { isUuid } from '#lib/data/ids';
import { getApiBaseUrl } from '#lib/server/config';

type QueueSnapshot = components['schemas']['PlayBackSnapshotResponse'];
type PlaybackDevices = components['schemas']['PlayBackDeviceResponse'][];

const TOKEN_RENEWAL_MARGIN_MS = 25_000;
const HEARTBEAT_INTERVAL_MS = 15_000;
const UNREGISTER_TIMEOUT_MS = 2_000;
const WEB_DEVICE_TYPE: components['schemas']['PlayBackDeviceType'] = 'Web';

// Tracks the newest relay of each device so a reload does not unregister its replacement.
const latestRelayByDevice = new Map<string, symbol>();

interface CloseOptions {
	exception?: unknown;
	unregisterDevice?: boolean;
}

export const GET: RequestHandler = async ({ locals, request, fetch }) => {
	if (!locals.user || !locals.accessToken || locals.accessTokenExpiresAt === null) {
		error(401, 'Sign in to synchronize playback.');
	}

	const deviceId = new URL(request.url).searchParams.get('deviceId');

	if (!isUuid(deviceId)) {
		error(400, 'A valid device ID is required.');
	}

	const accessToken = locals.accessToken;
	const apiBaseUrl = getApiBaseUrl();
	const deviceName = describeDevice(request.headers.get('user-agent'));
	const relayKey = `${locals.user.sub}:${deviceId.toLowerCase()}`;
	const relayToken = Symbol(relayKey);
	const connection = new HubConnectionBuilder()
		.withUrl(`${apiBaseUrl}/playback/hub`, {
			accessTokenFactory: () => accessToken
		})
		.withAutomaticReconnect()
		.configureLogging(LogLevel.Warning)
		.build();

	latestRelayByDevice.set(relayKey, relayToken);

	let streamController: ReadableStreamDefaultController<Uint8Array> | null = null;
	let isClosed = false;
	const encoder = new TextEncoder();
	const snapshotRequests = new AbortController();

	function closeStream({ exception, unregisterDevice = false }: CloseOptions = {}) {
		if (isClosed) {
			return;
		}

		isClosed = true;
		clearInterval(heartbeat);
		clearTimeout(tokenRenewal);
		request.signal.removeEventListener('abort', abortConnection);
		snapshotRequests.abort();

		if (exception) {
			streamController?.error(exception);
		} else {
			streamController?.close();
		}

		const isLatestRelay = latestRelayByDevice.get(relayKey) === relayToken;

		if (isLatestRelay) {
			latestRelayByDevice.delete(relayKey);
		}

		void stopConnection({ shouldUnregister: unregisterDevice && isLatestRelay });
	}

	async function stopConnection({ shouldUnregister }: { shouldUnregister: boolean }) {
		if (shouldUnregister) {
			await unregisterDevice();
		}

		await connection.stop();
	}

	async function unregisterDevice() {
		let timeout: ReturnType<typeof setTimeout> | undefined;
		const timedOut = new Promise<void>((resolve) => {
			timeout = setTimeout(resolve, UNREGISTER_TIMEOUT_MS);
		});

		try {
			await Promise.race([connection.invoke('UnregisterDevice', deviceId), timedOut]);
		} catch {
			// The device falls offline by itself when its heartbeat stops.
		} finally {
			clearTimeout(timeout);
		}
	}

	function writeSnapshot(snapshot: QueueSnapshot) {
		if (!streamController || isClosed) {
			return;
		}

		const event = `id: ${snapshot.version}\ndata: ${JSON.stringify(snapshot)}\n\n`;
		streamController.enqueue(encoder.encode(event));
	}

	function writeDevices(devices: PlaybackDevices) {
		if (!streamController || isClosed) {
			return;
		}

		const event = `event: devices\ndata: ${JSON.stringify(devices)}\n\n`;
		streamController.enqueue(encoder.encode(event));
	}

	async function loadLatestSnapshot(minimumVersion: number) {
		const response = await fetch(`${apiBaseUrl}/playback/queue`, {
			headers: { Authorization: `Bearer ${accessToken}` },
			cache: 'no-store',
			signal: snapshotRequests.signal
		});

		if (!response.ok) {
			throw new Error('Could not refresh the playback queue.');
		}

		const snapshot: QueueSnapshot = await response.json();

		if (Number(snapshot.version) >= minimumVersion) {
			writeSnapshot(snapshot);
		}
	}

	async function publishDevices() {
		const response = await fetch(`${apiBaseUrl}/playback/devices`, {
			headers: { Authorization: `Bearer ${accessToken}` },
			cache: 'no-store',
			signal: snapshotRequests.signal
		});

		if (!response.ok) {
			throw new Error('Could not refresh the playback devices.');
		}

		writeDevices(await response.json());
	}

	function registerDevice() {
		return connection.invoke('RegisterDevice', {
			deviceId,
			name: deviceName,
			type: WEB_DEVICE_TYPE
		});
	}

	async function registerAndPublishDevices() {
		await registerDevice();
		await publishDevices();
	}

	async function refreshPresence() {
		try {
			await connection.invoke('Heartbeat', deviceId);
		} catch {
			// The registration may have been cleaned up, or the connection is reconnecting.
			// Registering again is idempotent; a failure is retried on the next heartbeat.
			await registerDevice().catch(() => undefined);
		}
	}

	function abortConnection() {
		closeStream({ unregisterDevice: true });
	}

	function failStream(exception: unknown) {
		closeStream({ exception });
	}

	const heartbeat = setInterval(() => {
		if (!isClosed && streamController) {
			streamController.enqueue(encoder.encode(': heartbeat\n\n'));
			void refreshPresence();
		}
	}, HEARTBEAT_INTERVAL_MS);

	const tokenRenewal = setTimeout(
		() => closeStream(),
		Math.max(1_000, locals.accessTokenExpiresAt * 1000 - Date.now() - TOKEN_RENEWAL_MARGIN_MS)
	);

	const stream = new ReadableStream<Uint8Array>({
		start(controller) {
			streamController = controller;
			controller.enqueue(encoder.encode('retry: 3000\n\n'));
		},
		cancel() {
			streamController = null;
			closeStream({ unregisterDevice: true });
		}
	});

	request.signal.addEventListener('abort', abortConnection, { once: true });

	connection.on('QueueSnapshot', (snapshot: QueueSnapshot) => {
		writeSnapshot(snapshot);
	});

	connection.on('QueueChanged', (version: number) => {
		void loadLatestSnapshot(version).catch(failStream);
	});

	connection.on('DevicesChanged', () => {
		void publishDevices().catch(failStream);
	});

	connection.onreconnected(() => {
		void registerAndPublishDevices().catch(failStream);
	});

	connection.onclose((exception) => {
		failStream(exception ?? new Error('SignalR playback connection closed.'));
	});

	if (request.signal.aborted) {
		closeStream();
	} else {
		void connection.start().then(
			() => {
				// Queue synchronization does not depend on the registry: the heartbeat retries a failure.
				void registerAndPublishDevices().catch(() => undefined);
			},
			(cause: unknown) => {
				console.warn(
					`Connecting device ${deviceId} to the playback hub failed: ${cause instanceof Error ? cause.message : 'unknown error'}`
				);
				closeStream();
			}
		);
	}

	return new Response(stream, {
		headers: {
			'Content-Type': 'text/event-stream',
			'Cache-Control': 'private, no-store',
			'X-Accel-Buffering': 'no'
		}
	});
};
