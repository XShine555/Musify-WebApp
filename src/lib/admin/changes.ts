import { ADMIN_RESOURCE_ROUTE_SEGMENTS } from '#lib/data/admin';
import { describeCollectionCover } from '#lib/data/playlists';
import type { AdminResourceKind } from '#lib/types/admin';
import { reloadCover, uploadCover } from '#lib/upload/cover';

function toResourcePath(resource: { kind: AdminResourceKind; id: string }): string {
	return `/api/admin/${ADMIN_RESOURCE_ROUTE_SEGMENTS[resource.kind]}/${encodeURIComponent(resource.id)}`;
}

/** Saves an administrator's change and returns the changed item, checked with `isItem`. */
export async function saveAdminChange<Item>(options: {
	resource: { kind: AdminResourceKind; id: string };
	change: Record<string, unknown>;
	isItem: (value: unknown) => value is Item;
}): Promise<Item> {
	const response = await fetch(toResourcePath(options.resource), {
		method: 'PUT',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(options.change),
		cache: 'no-store'
	});

	if (!response.ok) {
		throw new Error(`The ${options.resource.kind} could not be saved (${response.status}).`);
	}

	const item: unknown = await response.json();

	if (!options.isItem(item)) {
		throw new Error(`Musify returned an invalid ${options.resource.kind}.`);
	}

	return item;
}

/** Sends a change that answers with no content. */
async function sendAdminCommand(options: {
	path: string;
	method: 'POST' | 'PUT' | 'PATCH';
	body: Record<string, unknown>;
	failureMessage: string;
}): Promise<void> {
	const response = await fetch(options.path, {
		method: options.method,
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(options.body),
		cache: 'no-store'
	});

	if (!response.ok) {
		throw new Error(`${options.failureMessage} (${response.status}).`);
	}
}

export function deleteAdminResource(options: {
	resource: { kind: AdminResourceKind; id: string };
	reason: string;
}): Promise<void> {
	return sendAdminCommand({
		path: `${toResourcePath(options.resource)}/deletion`,
		method: 'POST',
		body: { reason: options.reason },
		failureMessage: `The ${options.resource.kind} could not be deleted`
	});
}

/** Uploads a cover and puts it on the resource. */
export async function saveAdminCover(options: {
	resource: { kind: AdminResourceKind; id: string };
	cover: File;
	reason: string;
	signal: AbortSignal;
}): Promise<void> {
	const { resource, cover, reason, signal } = options;
	const kind = ADMIN_RESOURCE_ROUTE_SEGMENTS[resource.kind];
	const imageIntentId = await uploadCover({
		request: fetch,
		kind,
		cover,
		description: describeCollectionCover(cover),
		signal
	});

	await sendAdminCommand({
		path: toResourcePath(resource),
		method: 'PATCH',
		body: { imageIntentId, reason },
		failureMessage: `The ${resource.kind} cover could not be changed`
	});
	await reloadCover({ request: fetch, kind, id: resource.id, signal });
}

export function featureAdminPlaylist(options: {
	playlistId: string;
	isFeatured: boolean;
	reason: string;
}): Promise<void> {
	return sendAdminCommand({
		path: `${toResourcePath({ kind: 'playlist', id: options.playlistId })}/featured`,
		method: 'PUT',
		body: { isFeatured: options.isFeatured, reason: options.reason },
		failureMessage: 'The featured playlist could not be changed'
	});
}

/**
 * Joins the steps of one save. Running it again after a failure continues with the step that
 * failed, so a change that was already saved is not sent twice.
 */
export function createResumableSave(steps: readonly (() => Promise<void>)[]): () => Promise<void> {
	let doneCount = 0;

	return async () => {
		while (doneCount < steps.length) {
			await steps[doneCount]();
			doneCount += 1;
		}
	};
}
