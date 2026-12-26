import { describe, expect, it, vi } from 'vitest';

import { GET as getQueue, POST as sendCommand } from '#routes/api/playback/queue/+server.ts';
import { GET as getStream } from '#routes/api/tracks/[id]/stream/+server.ts';
import { ACCESS_TOKEN, sendToRoute } from '#tests/support/server-events';
import { createQueueSnapshot } from '#tests/support/playback-doubles';

vi.mock('$app/env', () => ({ dev: false }));
vi.mock('$app/env/private', () => ({ API_BASE_URL: 'https://api.example' }));

describe('Playback queue route', () => {
	const read = { path: '/api/playback/queue' };
	const command = {
		path: '/api/playback/queue',
		method: 'POST',
		body: { operation: { type: 'Clear' }, commandId: 'command', expectedVersion: 1 }
	};
	const problem = { title: 'Conflict', detail: 'The queue changed.' };

	it('answers the queue of the signed-in user', async () => {
		const snapshot = createQueueSnapshot(3);
		const { response, upstreamRequests } = await sendToRoute(getQueue, read, () =>
			Response.json(snapshot)
		);

		expect(response.status).toBe(200);
		expect(response.headers.get('cache-control')).toBe('private, no-store');
		expect(await response.json()).toEqual(snapshot);
		expect(upstreamRequests[0].headers.get('authorization')).toBe(`Bearer ${ACCESS_TOKEN}`);
	});

	it('sends a command and a checkpoint to their own API operations', async () => {
		const sent = await sendToRoute(sendCommand, command, () =>
			Response.json(createQueueSnapshot(2))
		);
		const saved = await sendToRoute(
			sendCommand,
			{ ...command, path: '/api/playback/queue?checkpoint' },
			() => new Response(null, { status: 204 })
		);

		expect(sent.response.status).toBe(200);
		expect(await sent.response.json()).toMatchObject({ version: 2 });
		expect(sent.upstreamRequests[0].url).toBe('https://api.example/playback/queue/commands');
		expect(await sent.upstreamRequests[0].json()).toEqual(command.body);

		expect(saved.response.status).toBe(204);
		expect(await saved.response.text()).toBe('');
		expect(saved.upstreamRequests[0].url).toBe('https://api.example/playback/queue/checkpoint');
	});

	// The browser reloads the queue after a 409, so the status has to reach it unchanged.
	it.each([401, 409, 503])('passes on a %i with and without an explanation', async (status) => {
		for (const [handler, request] of [
			[getQueue, read],
			[sendCommand, command]
		] as const) {
			const explained = await sendToRoute(handler, request, () =>
				Response.json(problem, { status })
			);
			const empty = await sendToRoute(
				handler,
				request,
				() => new Response(null, { status, headers: { 'content-length': '0' } })
			);

			expect(explained.response.status).toBe(status);
			expect(await explained.response.json()).toEqual(problem);
			expect(empty.response.status).toBe(status);
		}
	});

	it.each(['{', '[]', 'null', '"Clear"'])('refuses the malformed command %s', async (body) => {
		const { response, upstreamRequests } = await sendToRoute(
			sendCommand,
			{ ...command, body },
			() => Response.json({})
		);

		expect(response.status).toBe(400);
		expect(upstreamRequests).toEqual([]);
	});
});

describe('Track stream route', () => {
	const read = { path: '/api/tracks/first/stream', params: { id: 'first' } };
	const stream = {
		manifestUrl: 'https://media.example/audio.m4a',
		ticket: 'temporary-ticket',
		expiresInSeconds: 3600,
		listenId: 'listen-one',
		previewDurationSeconds: null
	};

	it('answers a private stream for the signed-in user', async () => {
		const { response, upstreamRequests } = await sendToRoute(getStream, read, () =>
			Response.json(stream)
		);

		expect(response.status).toBe(200);
		expect(response.headers.get('cache-control')).toBe('private, no-store');
		expect(await response.json()).toEqual(stream);
		expect(upstreamRequests[0].url).toBe('https://api.example/tracks/first/stream');
		expect(upstreamRequests[0].headers.get('authorization')).toBe(`Bearer ${ACCESS_TOKEN}`);
	});

	it('answers the preview of a visitor without a session', async () => {
		const preview = { ...stream, listenId: null, previewDurationSeconds: 20 };
		const { response, upstreamRequests } = await sendToRoute(
			getStream,
			{ ...read, visitor: 'anonymous' },
			() => Response.json(preview)
		);

		expect(response.status).toBe(200);
		expect(await response.json()).toEqual(preview);
		expect(upstreamRequests[0].headers.get('authorization')).toBeNull();
	});

	it.each([401, 404, 409, 503])('passes on a %i', async (status) => {
		const { response } = await sendToRoute(getStream, read, () =>
			Response.json({ title: 'Unavailable' }, { status })
		);

		expect(response.status).toBe(status);
	});

	it.each([
		['no content', () => new Response(null, { status: 204 })],
		['no ticket', () => Response.json({ ...stream, ticket: '' })],
		['an expired ticket', () => Response.json({ ...stream, expiresInSeconds: 0 })],
		['an unsafe address', () => Response.json({ ...stream, manifestUrl: 'javascript:alert(1)' })],
		['an invalid address', () => Response.json({ ...stream, manifestUrl: 'audio.m4a' })],
		['an invalid preview', () => Response.json({ ...stream, previewDurationSeconds: -1 })],
		['a list', () => Response.json([])]
	])('answers 502 to a stream with %s', async (_description, answer) => {
		const { response } = await sendToRoute(getStream, read, answer);

		expect(response.status).toBe(502);
	});
});
