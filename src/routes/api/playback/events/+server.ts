import { HubConnectionBuilder, LogLevel } from '@microsoft/signalr';
import { error } from '@sveltejs/kit';
import type { RequestHandler } from '#route-types/api/playback/events';
import type { components } from '#lib/api/playback-schema';
import { getApiBaseUrl } from '#lib/server/config';

type QueueSnapshot = components['schemas']['PlayBackSnapshot'];

export const GET: RequestHandler = async ({ locals, request, fetch }) => {
	if (!locals.user || !locals.accessToken) {
		error(401, 'Sign in to synchronize playback.');
	}

	const accessToken = locals.accessToken;
	const apiBaseUrl = getApiBaseUrl();
	const connection = new HubConnectionBuilder()
		.withUrl(`${apiBaseUrl}/PlayBack/Hub`, {
			accessTokenFactory: () => accessToken
		})
		.withAutomaticReconnect()
		.configureLogging(LogLevel.Warning)
		.build();

	let streamController: ReadableStreamDefaultController<Uint8Array> | null = null;
	let isClosed = false;
	const encoder = new TextEncoder();

	function closeStream(exception?: unknown) {
		if (isClosed) {
			return;
		}

		isClosed = true;
		clearInterval(heartbeat);
		request.signal.removeEventListener('abort', abortConnection);

		if (exception) {
			streamController?.error(exception);
		} else {
			streamController?.close();
		}

		void connection.stop();
	}

	function writeSnapshot(snapshot: QueueSnapshot) {
		if (!streamController || isClosed) {
			return;
		}

		const event = `id: ${snapshot.version}\ndata: ${JSON.stringify(snapshot)}\n\n`;
		streamController.enqueue(encoder.encode(event));
	}

	async function loadLatestSnapshot(minimumVersion: number) {
		const response = await fetch(`${apiBaseUrl}/PlayBack/Queue`, {
			headers: { Authorization: `Bearer ${accessToken}` },
			cache: 'no-store',
			signal: request.signal
		});

		if (!response.ok) {
			throw new Error('Could not refresh the playback queue.');
		}

		const snapshot: QueueSnapshot = await response.json();

		if (Number(snapshot.version) >= minimumVersion) {
			writeSnapshot(snapshot);
		}
	}

	function abortConnection() {
		closeStream();
	}

	const heartbeat = setInterval(() => {
		if (!isClosed && streamController) {
			streamController.enqueue(encoder.encode(': heartbeat\n\n'));
		}
	}, 15000);

	const stream = new ReadableStream<Uint8Array>({
		start(controller) {
			streamController = controller;
		},
		cancel() {
			closeStream();
		}
	});

	request.signal.addEventListener('abort', abortConnection, { once: true });

	connection.on('QueueSnapshot', (snapshot: QueueSnapshot) => {
		writeSnapshot(snapshot);
	});

	connection.on('QueueChanged', (version: number) => {
		void loadLatestSnapshot(version).catch((exception: unknown) => {
			closeStream(exception);
		});
	});

	connection.onclose((exception) => {
		closeStream(exception ?? new Error('SignalR playback connection closed.'));
	});

	try {
		await connection.start();
	} catch {
		closeStream();
		error(503, 'PlayBack synchronization is unavailable.');
	}

	return new Response(stream, {
		headers: {
			'Content-Type': 'text/event-stream',
			'Cache-Control': 'private, no-store',
			'X-Accel-Buffering': 'no'
		}
	});
};
