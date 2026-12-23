/** A change that was not completed. */
export class MutationError extends Error {
	constructor(
		message: string,
		/** The server may have applied the change, so it must be checked and never repeated. */
		readonly isUncertain: boolean
	) {
		super(message);
	}
}

type JsonRequest = {
	request: typeof fetch;
	path: string;
	method: 'POST' | 'PUT' | 'PATCH';
	body: unknown;
	signal?: AbortSignal;
	/** Shown with the status when the server rejects the change, so it has no final period. */
	failureMessage: string;
	/** Shown when nobody can tell whether the change was made. */
	uncertainMessage: string;
};

/**
 * Sends one change to this app's own API and returns the answer. A status below 500 means the
 * server rejected it, so it can be corrected and sent again; a 5xx or a lost response leaves the
 * result uncertain.
 */
export async function requestJson(options: JsonRequest): Promise<unknown> {
	const { request, path, method, body, signal, failureMessage, uncertainMessage } = options;
	let response: Response;

	try {
		response = await request(path, {
			method,
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(body),
			signal,
			cache: 'no-store'
		});
	} catch {
		throw new MutationError(uncertainMessage, true);
	}

	if (response.status >= 500) {
		throw new MutationError(uncertainMessage, true);
	}

	if (!response.ok) {
		throw new MutationError(`${failureMessage} (${response.status}).`, false);
	}

	try {
		return await response.json();
	} catch {
		throw new MutationError(uncertainMessage, true);
	}
}
