import { createGuard, isListOf } from '#lib/data/guards';
import { isUuid } from '#lib/data/ids';
import { describeCollectionCover } from '#lib/data/playlists';
import { reloadCover, uploadCover } from '#lib/upload/cover';
import { MutationError, requestJson } from '#lib/utils/mutation';

type AlbumDraft = {
	title: string;
	description: string;
	/** Required for a new album; an existing one keeps its cover without it. */
	cover: File | null;
	trackIds: string[];
};

/** The details of an album are saved first and its songs afterwards, so some of them may fail. */
type AlbumSave = { albumId: string; failedTrackIds: string[] };

type SaveRequest = { request: typeof fetch; signal: AbortSignal };

const isAlbumSave = createGuard<AlbumSave>({
	albumId: isUuid,
	failedTrackIds: isListOf(isUuid)
});

/** Creates an album, or changes the one with `albumId`. */
export async function saveAlbumDraft(
	options: SaveRequest & { draft: AlbumDraft; albumId?: string }
): Promise<AlbumSave> {
	const { request, signal, draft, albumId } = options;
	const uncertainMessage = albumId
		? 'The album may not have been saved. Reload the page before trying again.'
		: 'Album creation was not confirmed. Check Albums before creating another album.';

	const pictureIntentId = draft.cover
		? await uploadCover({
				request,
				kind: 'albums',
				cover: draft.cover,
				description: describeCollectionCover(draft.cover),
				signal
			})
		: null;
	const details = {
		title: draft.title,
		description: draft.description || null,
		trackIds: draft.trackIds
	};
	const saved = await requestJson({
		request,
		path: albumId ? `/api/albums/${encodeURIComponent(albumId)}` : '/api/albums',
		method: albumId ? 'PUT' : 'POST',
		body: albumId ? details : { ...details, pictureIntentId },
		signal,
		failureMessage: albumId ? 'The album could not be saved' : 'The album could not be created',
		uncertainMessage
	});

	if (!isAlbumSave(saved)) {
		throw new MutationError(uncertainMessage, true);
	}

	// An edit sends the full details first; the new cover is a separate picture change.
	if (albumId && pictureIntentId) {
		await changeAlbumCover({ request, signal, albumId, imageIntentId: pictureIntentId });
	}

	return saved;
}

async function changeAlbumCover(
	options: SaveRequest & { albumId: string; imageIntentId: string }
): Promise<void> {
	const { request, signal, albumId, imageIntentId } = options;

	await requestJson({
		request,
		path: `/api/albums/${encodeURIComponent(albumId)}`,
		method: 'PATCH',
		body: { imageIntentId },
		signal,
		failureMessage: 'The album details were saved, but the cover could not be changed',
		uncertainMessage:
			'The album details were saved, but the cover change is uncertain. Reload the page before trying again.'
	});
	await reloadCover({ request, kind: 'albums', id: albumId, signal });
}
