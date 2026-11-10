import { HubConnectionBuilder, LogLevel } from '@microsoft/signalr';
import { error } from '@sveltejs/kit';
import type { RequestHandler } from '#route-types/api/playback/events';
import type { components } from '#lib/api/playback-schema';
import { getApiBaseUrl } from '#lib/server/config';

type QueueSnapshot = components['schemas']['PlayBackSnapshotResponse'];

const TOKEN_RENEWAL_MARGIN_MS = 25_000;
const HEARTBEAT_INTERVAL_MS = 15_000;

export const GET: RequestHandler = async ({ locals, request, fetch }) => {
	if (!locals.user || !locals.accessToken || locals.accessTokenExpiresAt === null) {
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
	const snapshotRequests = new AbortController();

	function closeStream(exception?: unknown) {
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

	function abortConnection() {
		closeStream();
	}

	const heartbeat = setInterval(() => {
		if (!isClosed && streamController) {
			streamController.enqueue(encoder.encode(': heartbeat\n\n'));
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

	if (request.signal.aborted) {
		closeStream();
	} else {
		void connection.start().catch(() => closeStream());
	}

	return new Response(stream, {
		headers: {
			'Content-Type': 'text/event-stream',
			'Cache-Control': 'private, no-store',
			'X-Accel-Buffering': 'no'
		}
	});
};
