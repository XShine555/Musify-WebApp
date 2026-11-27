import type { AdminResourceKind } from '#lib/types/admin';

/** The administration API route segment of each resource kind. */
function toRouteKind(kind: AdminResourceKind): string {
	switch (kind) {
		case 'song':
			return 'tracks';
		case 'playlist':
			return 'playlists';
		case 'album':
			return 'albums';
	}
}

function toResourcePath(resource: { kind: AdminResourceKind; id: string }): string {
	return `/api/admin/${toRouteKind(resource.kind)}/${encodeURIComponent(resource.id)}`;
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

export async function deleteAdminResource(options: {
	resource: { kind: AdminResourceKind; id: string };
	reason: string;
}): Promise<void> {
	const response = await fetch(`${toResourcePath(options.resource)}/deletion`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ reason: options.reason }),
		cache: 'no-store'
	});

	if (!response.ok) {
		throw new Error(`The ${options.resource.kind} could not be deleted (${response.status}).`);
	}
}
