import {
	ADMIN_RESOURCE_ROUTE_SEGMENTS,
	isAdminSong,
	parseAdminCollectionSongs,
	toAdminCollectionCandidate
} from '#lib/data/admin';
import type { AdminCollectionKind, AdminCollectionSong } from '#lib/types/admin';
import { parseItemPage } from '#lib/utils/infinite-pages.svelte.ts';

/** Songs of one playlist or album, through the administration API route. */
export async function fetchAdminCollectionSongs(
	collection: { kind: AdminCollectionKind; id: string },
	signal: AbortSignal
): Promise<AdminCollectionSong[]> {
	const path = `/api/admin/${ADMIN_RESOURCE_ROUTE_SEGMENTS[collection.kind]}/${encodeURIComponent(collection.id)}/tracks`;
	const response = await fetch(path, { cache: 'no-store', signal });

	if (!response.ok) {
		throw new Error(`The songs could not be loaded (${response.status}).`);
	}

	return parseAdminCollectionSongs(await response.json());
}

/** First page of catalog songs matching the text, offered as songs to add to a collection. */
export async function searchAdminCollectionCandidates(
	search: string,
	signal: AbortSignal
): Promise<AdminCollectionSong[]> {
	const response = await fetch(`/api/admin/tracks?${new URLSearchParams({ q: search })}`, {
		cache: 'no-store',
		signal
	});

	if (!response.ok) {
		throw new Error(`The songs could not be loaded (${response.status}).`);
	}

	return parseItemPage(await response.json(), isAdminSong).items.map(toAdminCollectionCandidate);
}
