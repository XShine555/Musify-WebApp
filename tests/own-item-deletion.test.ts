import { describe, expect, it, vi } from 'vitest';

import { deleteOwnItem } from '#lib/collections/delete';
import { MutationError } from '#lib/utils/mutation';

const ID = '3f2b1c0e-8a4d-4c5b-9e6f-1a2b3c4d5e6f';

function deleteWith(answer: () => Promise<Response>) {
	const request = vi.fn<typeof fetch>(answer);
	const deletion = deleteOwnItem({
		request,
		kind: 'song',
		id: ID,
		signal: new AbortController().signal
	});

	return { request, deletion };
}

describe('deletion of own songs and albums', () => {
	it('accepts a confirmed deletion and an item that is already gone', async () => {
		for (const status of [204, 404]) {
			const { request, deletion } = deleteWith(async () => new Response(null, { status }));

			await expect(deletion).resolves.toBeUndefined();
			expect(request).toHaveBeenCalledExactlyOnceWith(
				`/api/tracks/${ID}`,
				expect.objectContaining({ method: 'DELETE' })
			);
		}
	});

	it('lets the user try again after a refusal, and says when a song is being processed', async () => {
		const busy = deleteWith(async () => new Response(null, { status: 409 })).deletion;
		await expect(busy).rejects.toMatchObject({ isUncertain: false });
		await expect(busy).rejects.toThrow('still being processed');

		const refused = deleteWith(async () => new Response(null, { status: 403 })).deletion;
		await expect(refused).rejects.toEqual(
			new MutationError('The song could not be deleted (403).', false)
		);
	});

	it('reports a lost or failed answer as uncertain without repeating the request', async () => {
		for (const answer of [
			async () => new Response(null, { status: 503 }),
			async () => {
				throw new TypeError('Lost response');
			}
		]) {
			const { request, deletion } = deleteWith(answer);

			await expect(deletion).rejects.toMatchObject({ isUncertain: true });
			expect(request).toHaveBeenCalledOnce();
		}
	});
});
