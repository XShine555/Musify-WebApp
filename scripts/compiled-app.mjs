import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:net';

const START_ATTEMPTS = 100;
const START_RETRY_DELAY_MS = 100;

/** Starts a server on a free local port and returns its origin. */
export async function listen(server) {
	server.listen(0, '127.0.0.1');
	await once(server, 'listening');

	return `http://127.0.0.1:${server.address().port}`;
}

export function close(server) {
	return new Promise((resolve) => server.close(resolve));
}

/** Requests a page of the compiled app as its proxy would, so its origin is plain HTTP. */
export function appFetch(input, options = {}) {
	const headers = new Headers(options.headers);
	headers.set('x-forwarded-proto', 'http');

	return fetch(input, { redirect: 'manual', ...options, headers });
}

/** Runs the server in `build/` with only the given settings while `run` uses it. */
export async function withApp(settings, run) {
	const reservation = createServer();
	const origin = await listen(reservation);
	await close(reservation);

	const server = spawn(process.execPath, ['build/index.js'], {
		env: {
			...process.env,
			API_BASE_URL: '',
			ZITADEL_ISSUER: '',
			ZITADEL_CLIENT_ID: '',
			ZITADEL_CLIENT_SECRET: '',
			SESSION_SECRET: '',
			AUTH_ALLOW_INSECURE_HTTP: 'false',
			...settings,
			AUTH_REDIRECT_URI: `${origin}/auth/callback`,
			AUTH_POST_LOGOUT_URI: `${origin}/`,
			HOST: '127.0.0.1',
			PORT: new URL(origin).port,
			PROTOCOL_HEADER: 'x-forwarded-proto'
		},
		stdio: ['ignore', 'pipe', 'pipe']
	});
	const closed = once(server, 'close');
	let output = '';
	server.stdout.on('data', (chunk) => (output += chunk));
	server.stderr.on('data', (chunk) => (output += chunk));

	try {
		await waitUntilReady(origin, server, () => output);
		await run(origin);
	} finally {
		server.kill();
		await closed;
	}
}

async function waitUntilReady(origin, server, readOutput) {
	for (let attempt = 0; attempt < START_ATTEMPTS; attempt++) {
		assert.equal(server.exitCode, null, `The server exited: ${readOutput()}`);

		try {
			if ((await fetch(`${origin}/health`)).ok) {
				return;
			}
		} catch {
			// The server is not listening yet.
		}

		await new Promise((resolve) => setTimeout(resolve, START_RETRY_DELAY_MS));
	}

	assert.fail(`The server did not start: ${readOutput()}`);
}
