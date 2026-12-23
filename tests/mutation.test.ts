import { describe, expect, it, vi } from 'vitest';

import { MutationError, requestJson } from '#lib/utils/mutation';

const change = {
	path: '/api/songs',
	method: 'POST' as const,
	body: { title: 'Song' },
	failureMessage: 'The song could not be saved',
	uncertainMessage: 'Check your library first.'
};

describe('requestJson', () => {
	it('lets a rejected change be corrected and sent again', async () => {
		const request = vi.fn(async () => Response.json({}, { status: 422 }));

		await expect(requestJson({ ...change, request })).rejects.toMatchObject({
			isUncertain: false,
			message: 'The song could not be saved (422).'
		});
		expect(request).toHaveBeenCalledOnce();
	});

	it.each([
		['a server error', async () => Response.json({}, { status: 502 })],
		['a lost response', async () => Promise.reject(new TypeError('Failed to fetch'))],
		['an unreadable answer', async () => new Response('<html>')]
	])('never repeats the change and reports it as uncertain after %s', async (_name, answer) => {
		const request = vi.fn(answer);
		const failure = await requestJson({ ...change, request }).catch((cause: unknown) => cause);

		expect(failure).toBeInstanceOf(MutationError);
		expect(failure).toMatchObject({ isUncertain: true, message: 'Check your library first.' });
		expect(request).toHaveBeenCalledOnce();
	});
});
