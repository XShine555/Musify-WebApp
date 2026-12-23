import { createGuard, isListOf } from '#lib/data/guards';
import { isUuid } from '#lib/data/ids';
import { describeCollectionCover } from '#lib/data/playlists';
import { uploadCover } from '#lib/upload/cover';
import { MutationError, requestJson } from '#lib/utils/mutation';

type AlbumDraft = { title: string; description: string; cover: File; trackIds: string[] };

/** An album is created first and its songs are added afterwards, so some of them may fail. */
type AlbumCreation = { albumId: string; failedTrackIds: string[] };

const UNCERTAIN_MESSAGE =
	'Album creation was not confirmed. Check Albums before creating another album.';

const isAlbumCreation = createGuard<AlbumCreation>({
	albumId: isUuid,
	failedTrackIds: isListOf(isUuid)
});

export async function saveAlbum(
	request: typeof fetch,
	draft: AlbumDraft,
	signal: AbortSignal
): Promise<AlbumCreation> {
	const pictureIntentId = await uploadCover({
		request,
		kind: 'albums',
		cover: draft.cover,
		description: describeCollectionCover(draft.cover),
		signal
	});
	const creation = await requestJson({
		request,
		path: '/api/albums',
		method: 'POST',
		body: {
			title: draft.title,
			description: draft.description || null,
			pictureIntentId,
			trackIds: draft.trackIds
		},
		signal,
		failureMessage: 'The album could not be created',
		uncertainMessage: UNCERTAIN_MESSAGE
	});

	if (!isAlbumCreation(creation)) {
		throw new MutationError(UNCERTAIN_MESSAGE, true);
	}

	return creation;
}
