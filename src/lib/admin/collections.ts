import { parseAdminCollectionSongs } from '#lib/data/admin';
import type { AdminCollectionKind, AdminCollectionSong } from '#lib/types/admin';

/** Songs of one playlist or album, through the administration API route. */
export async function fetchAdminCollectionSongs(
	collection: { kind: AdminCollectionKind; id: string },
	signal: AbortSignal
): Promise<AdminCollectionSong[]> {
	const path = `/api/admin/${collection.kind}s/${encodeURIComponent(collection.id)}/tracks`;
	const response = await fetch(path, { cache: 'no-store', signal });

	if (!response.ok) {
		throw new Error(`The songs could not be loaded (${response.status}).`);
	}

	return parseAdminCollectionSongs(await response.json());
}
