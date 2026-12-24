import { MutationError } from '#lib/utils/mutation';

const PATHS = { song: '/api/tracks', album: '/api/albums' };

/**
 * Deletes a song or an album of the signed-in user. A missing one counts as deleted, because that
 * is what the user asked for. A lost confirmation is reported as uncertain and never retried.
 */
export async function deleteOwnItem(options: {
	request: typeof fetch;
	kind: keyof typeof PATHS;
	id: string;
	signal: AbortSignal;
}): Promise<void> {
	const { request, kind, id, signal } = options;
	let status: number;

	try {
		const response = await request(`${PATHS[kind]}/${encodeURIComponent(id)}`, {
			method: 'DELETE',
			cache: 'no-store',
			signal
		});
		status = response.status;
	} catch {
		status = 0;
	}

	if (status === 204 || status === 404) {
		return;
	}

	if (status === 409) {
		throw new MutationError(
			`The ${kind} is still being processed. Try again when it is ready.`,
			false
		);
	}

	if (status >= 400 && status < 500) {
		throw new MutationError(`The ${kind} could not be deleted (${status}).`, false);
	}

	throw new MutationError(
		'The deletion result is uncertain. Refresh the page before trying again.',
		true
	);
}
