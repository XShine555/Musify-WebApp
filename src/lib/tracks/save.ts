import { isRecord } from '#lib/data/guards';
import { describeUploadFile, validateUploadMetadata } from '#lib/data/upload';
import type { Genre, GenreOption } from '#lib/data/upload';
import type { ManagedTrack } from '#lib/types/music';
import { reloadCover, uploadCover } from '#lib/upload/cover';
import { MutationError, requestJson } from '#lib/utils/mutation';

const SAVE_MESSAGES = {
	failureMessage: 'The song could not be saved',
	uncertainMessage: 'The song may not have been saved. Refresh your library.'
};

export async function saveTrackDraft(options: {
	request: typeof fetch;
	track: ManagedTrack;
	title: string;
	genres: Genre[];
	availableGenres: readonly GenreOption[];
	cover: File | null;
	signal: AbortSignal;
	isIllustrative: boolean;
}): Promise<void> {
	const { request, track, title, genres, availableGenres, cover, signal, isIllustrative } = options;

	if (isIllustrative) {
		throw new MutationError('Illustrative songs cannot be saved.', false);
	}

	validateUploadMetadata(title, genres, availableGenres);

	const imageIntentId = cover
		? await uploadCover({
				request,
				kind: 'tracks',
				cover,
				description: describeUploadFile(cover, 'picture'),
				signal
			})
		: null;
	const path = `/api/tracks/${encodeURIComponent(track.id)}`;
	let savedTrack = await requestJson({
		request,
		path,
		method: 'PUT',
		body: { title: title.trim(), tags: genres },
		signal,
		...SAVE_MESSAGES
	});

	// The cover is a separate image change applied after the full metadata update.
	if (imageIntentId) {
		savedTrack = await requestJson({
			request,
			path,
			method: 'PATCH',
			body: { imageIntentId },
			signal,
			...SAVE_MESSAGES
		});
	}

	if (!isRecord(savedTrack) || savedTrack.id !== track.id) {
		throw new MutationError('The saved song could not be verified. Refresh your library.', true);
	}

	if (imageIntentId) {
		await reloadCover({ request, kind: 'tracks', id: track.id, signal });
	}
}
