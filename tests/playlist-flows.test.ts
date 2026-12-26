import { describe, expect, it, vi } from 'vitest';

import { DeletionFlow } from '#lib/collections/deletion-flow.svelte.ts';
import { createMutationState, MutationCoordinator } from '#lib/collections/mutations.svelte.ts';
import { deletePlaylist } from '#lib/playlists/delete';
import { PlaylistTrackRemovalFlow } from '#lib/playlists/removal-flow.svelte.ts';

const PLAYLIST_ID = '3f2b1c0e-8a4d-4c5b-9e6f-1a2b3c4d5e6f';
const TRACK_ID = '9b8a7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d';
const TARGET = { id: PLAYLIST_ID, name: 'Road trip' };

function response(status: number, body?: unknown): Response {
	return new Response(body === undefined ? null : JSON.stringify(body), { status });
}

function createDeletionFlow(request: typeof fetch, coordinator?: MutationCoordinator) {
	const locks = coordinator ?? new MutationCoordinator(createMutationState());
	const onDeleted = vi.fn();
	const { signal } = new AbortController();
	const flow = new DeletionFlow({
		deleteItem: (playlistId) => deletePlaylist({ request, playlistId, signal }),
		coordinator: locks,
		signal,
		onDeleted
	});

	return { flow, locks, onDeleted };
}

function createRemovalFlow(request: typeof fetch) {
	const locks = new MutationCoordinator(createMutationState());
	const onRemoved = vi.fn();
	const flow = new PlaylistTrackRemovalFlow({
		request,
		coordinator: locks,
		signal: new AbortController().signal,
		onRemoved
	});

	return { flow, locks, onRemoved };
}

describe('playlist deletion flow', () => {
	it('stays pending during the request and closes after a confirmed deletion', async () => {
		let finish: (value: Response) => void = () => undefined;
		const request = vi.fn(() => new Promise<Response>((resolve) => (finish = resolve)));
		const { flow, locks, onDeleted } = createDeletionFlow(request as unknown as typeof fetch);

		flow.open(TARGET);
		const confirmation = flow.confirm();

		expect(flow.isBusy).toBe(true);
		expect(locks.status('delete', PLAYLIST_ID)).toBe('pending');

		finish(response(204));
		await confirmation;

		expect(flow.isBusy).toBe(false);
		expect(flow.target).toBeNull();
		expect(locks.isLocked('delete', PLAYLIST_ID)).toBe(false);
		expect(onDeleted).toHaveBeenCalledWith(TARGET);
	});

	it('marks a lost confirmation uncertain, locks it and never retries', async () => {
		const request = vi.fn((input: RequestInfo | URL) => {
			if (String(input) === `/api/playlists/${PLAYLIST_ID}`) {
				return Promise.resolve(response(503));
			}

			return Promise.resolve(response(500));
		});
		const { flow, locks, onDeleted } = createDeletionFlow(request as unknown as typeof fetch);

		flow.open(TARGET);
		await flow.confirm();

		expect(flow.isUncertain).toBe(true);
		expect(flow.errorMessage).toBe(
			'The deletion result is uncertain. Refresh the page before trying again.'
		);
		expect(locks.status('delete', PLAYLIST_ID)).toBe('uncertain');
		expect(onDeleted).not.toHaveBeenCalled();

		const callsBeforeRetry = request.mock.calls.length;
		await flow.confirm();

		expect(request.mock.calls.length).toBe(callsBeforeRetry);
	});

	it('counts a playlist that is already being removed as deleted', async () => {
		const request = vi.fn((input: RequestInfo | URL) =>
			Promise.resolve(String(input) === '/api/playlists' ? response(200, []) : response(409))
		);
		const { flow, locks, onDeleted } = createDeletionFlow(request as unknown as typeof fetch);

		flow.open(TARGET);
		await flow.confirm();

		expect(request).toHaveBeenCalledTimes(2);
		expect(flow.errorMessage).toBe('');
		expect(locks.isLocked('delete', PLAYLIST_ID)).toBe(false);
		expect(onDeleted).toHaveBeenCalledWith(TARGET);
	});

	it('releases the lock and shows the message after a certain failure', async () => {
		const request = vi.fn(() => Promise.resolve(response(403)));
		const { flow, locks, onDeleted } = createDeletionFlow(request as unknown as typeof fetch);

		flow.open(TARGET);
		await flow.confirm();

		expect(flow.errorMessage).toBe('The playlist could not be deleted (403).');
		expect(flow.isUncertain).toBe(false);
		expect(flow.isBusy).toBe(false);
		expect(flow.target).toEqual(TARGET);
		expect(locks.isLocked('delete', PLAYLIST_ID)).toBe(false);
		expect(onDeleted).not.toHaveBeenCalled();
	});

	it('opens locked when another consumer already left the deletion uncertain', () => {
		const request = vi.fn();
		const locks = new MutationCoordinator(createMutationState());
		locks.begin('delete', PLAYLIST_ID);
		locks.markUncertain('delete', PLAYLIST_ID);
		const { flow } = createDeletionFlow(request as unknown as typeof fetch, locks);

		flow.open(TARGET);

		expect(flow.isUncertain).toBe(true);
		expect(flow.errorMessage).toContain('uncertain');
	});
});

describe('playlist track removal flow', () => {
	it('explains a conflict once and lets the user try again', async () => {
		const request = vi.fn(() => Promise.resolve(response(409)));
		const { flow, locks, onRemoved } = createRemovalFlow(request as unknown as typeof fetch);

		const outcome = await flow.remove({ playlistId: PLAYLIST_ID, trackId: TRACK_ID });

		expect(outcome).toBe('failed');
		expect(request).toHaveBeenCalledOnce();
		expect(flow.errorMessage).toBe('The song could not be removed (409).');
		expect(locks.isLocked('remove', PLAYLIST_ID, TRACK_ID)).toBe(false);
		expect(onRemoved).not.toHaveBeenCalled();
	});

	it('completes the lock and reports a confirmed removal', async () => {
		const request = vi.fn(() => Promise.resolve(response(204)));
		const { flow, locks, onRemoved } = createRemovalFlow(request as unknown as typeof fetch);

		const outcome = await flow.remove({ playlistId: PLAYLIST_ID, trackId: TRACK_ID });

		expect(outcome).toBe('removed');
		expect(flow.pendingTrackId).toBeNull();
		expect(locks.isLocked('remove', PLAYLIST_ID, TRACK_ID)).toBe(false);
		expect(onRemoved).toHaveBeenCalledWith({ playlistId: PLAYLIST_ID, trackId: TRACK_ID });
	});

	it('marks a lost confirmation uncertain and refuses a second attempt', async () => {
		const request = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
			if (init?.method === 'DELETE') {
				return Promise.resolve(response(500));
			}

			return Promise.resolve(response(500));
		});
		const { flow, locks } = createRemovalFlow(request as unknown as typeof fetch);

		const outcome = await flow.remove({ playlistId: PLAYLIST_ID, trackId: TRACK_ID });

		expect(outcome).toBe('failed');
		expect(flow.errorMessage).toBe(
			'The removal result is uncertain. Refresh this playlist before trying again.'
		);
		expect(locks.status('remove', PLAYLIST_ID, TRACK_ID)).toBe('uncertain');

		const callsBeforeRetry = request.mock.calls.length;
		const retry = await flow.remove({ playlistId: PLAYLIST_ID, trackId: TRACK_ID });

		expect(retry).toBe('skipped');
		expect(request.mock.calls.length).toBe(callsBeforeRetry);
	});

	it('releases the lock and keeps the message after a certain failure', async () => {
		const request = vi.fn(() => Promise.resolve(response(403)));
		const { flow, locks, onRemoved } = createRemovalFlow(request as unknown as typeof fetch);

		const outcome = await flow.remove({ playlistId: PLAYLIST_ID, trackId: TRACK_ID });

		expect(outcome).toBe('failed');
		expect(flow.errorMessage).toBe('The song could not be removed (403).');
		expect(locks.isLocked('remove', PLAYLIST_ID, TRACK_ID)).toBe(false);
		expect(onRemoved).not.toHaveBeenCalled();
	});
});
