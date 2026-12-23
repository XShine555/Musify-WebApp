import { MAX_TITLE_LENGTH_CHARACTERS } from '#lib/data/limits';
import {
	describeUploadFile,
	parseUploadReservation,
	validateUploadGenres,
	validateUploadMetadata
} from '#lib/data/upload';
import type { Genre, GenreOption } from '#lib/data/upload';
import { uploadToStorage } from '#lib/upload/storage';
import { MutationError, requestJson } from '#lib/utils/mutation';

export type UploadDraft = {
	id: string;
	audio: File;
	title: string;
	cover: File | null;
	coverSrc?: string;
	tags: Genre[];
	isExplicit: boolean;
	stage: 'draft' | 'uploading' | 'uploaded' | 'failed';
	trackId?: string;
	error?: string;
	isCreationUncertain?: boolean;
};

type DraftChanges = Pick<UploadDraft, 'title' | 'cover' | 'tags' | 'isExplicit'>;

export function isDraftReady(draft: UploadDraft) {
	return draft.stage === 'draft' && Boolean(draft.title.trim() && draft.cover && draft.tags.length);
}

/** The state of a draft as the review lists show it. */
export function describeDraftStatus(draft: UploadDraft): {
	label: string;
	tone: 'error' | 'pending' | 'processing' | 'ready';
} {
	switch (draft.stage) {
		case 'uploaded':
			return { label: 'Uploaded', tone: 'ready' };
		case 'uploading':
			return { label: 'Processing', tone: 'processing' };
		case 'failed':
			return { label: 'Error', tone: 'error' };
		case 'draft':
			break;
	}

	if (!draft.title.trim()) {
		return { label: 'Missing title', tone: 'pending' };
	}

	if (!draft.cover) {
		return { label: 'Missing cover', tone: 'pending' };
	}

	if (!draft.tags.length) {
		return { label: 'Missing genres', tone: 'pending' };
	}

	return { label: 'Ready', tone: 'ready' };
}

export class UploadController {
	drafts = $state.raw<readonly UploadDraft[]>([]);
	isUploading = $state(false);
	private abortController: AbortController | null = null;
	private disposed = false;

	constructor(
		private readonly request: typeof fetch,
		/** The offered genres, which arrive after the page. */
		private readonly readGenres: () => readonly GenreOption[]
	) {}

	private updateDraft(id: string, patch: Partial<UploadDraft>) {
		this.drafts = this.drafts.map((draft) => (draft.id === id ? { ...draft, ...patch } : draft));
	}

	addFiles(files: readonly File[]) {
		if (this.disposed || this.isUploading) {
			return;
		}

		files.forEach((file) => describeUploadFile(file, 'audio'));
		const drafts = files.map((audio): UploadDraft => ({
			id: crypto.randomUUID(),
			audio,
			title: audio.name.replace(/\.[^.]+$/, ''),
			cover: null,
			tags: [],
			isExplicit: false,
			stage: 'draft'
		}));

		this.drafts = [...this.drafts, ...drafts];
	}

	saveDraft(id: string, changes: DraftChanges) {
		const draft = this.drafts.find((draft) => draft.id === id);
		if (
			this.disposed ||
			this.isUploading ||
			draft?.isCreationUncertain ||
			(draft?.stage !== 'draft' && draft?.stage !== 'failed')
		) {
			return;
		}

		if (changes.title.trim().length > MAX_TITLE_LENGTH_CHARACTERS) {
			throw new Error(`The title must not exceed ${MAX_TITLE_LENGTH_CHARACTERS} characters.`);
		}

		if (changes.tags.length) {
			validateUploadGenres(changes.tags, this.readGenres());
		}

		if (changes.cover) {
			describeUploadFile(changes.cover, 'picture');
		}

		let coverSrc = draft.coverSrc;
		if (draft.cover !== changes.cover) {
			if (coverSrc) {
				URL.revokeObjectURL(coverSrc);
			}

			coverSrc = changes.cover ? URL.createObjectURL(changes.cover) : undefined;
		}

		this.updateDraft(id, {
			...changes,
			title: changes.title,
			tags: [...changes.tags],
			coverSrc,
			stage: 'draft',
			error: undefined
		});
	}

	removeDraft(id: string) {
		const draft = this.drafts.find((draft) => draft.id === id);
		if (this.disposed || this.isUploading || !draft) {
			return;
		}

		if (draft.coverSrc) {
			URL.revokeObjectURL(draft.coverSrc);
		}

		this.drafts = this.drafts.filter((draft) => draft.id !== id);
	}

	private postJson(path: string, body: unknown, signal: AbortSignal): Promise<unknown> {
		return requestJson({
			request: this.request,
			path,
			method: 'POST',
			body,
			signal,
			failureMessage: 'The upload operation failed',
			uncertainMessage: 'The upload was not confirmed.'
		});
	}

	async uploadAll() {
		const drafts = this.drafts.filter((draft) => draft.stage !== 'uploaded');
		if (this.disposed || this.isUploading || !drafts.length || !drafts.every(isDraftReady)) {
			return;
		}

		const abortController = new AbortController();
		this.abortController = abortController;
		this.isUploading = true;

		try {
			for (const draft of drafts) {
				if (this.disposed) {
					return;
				}

				this.updateDraft(draft.id, { stage: 'uploading', error: undefined });

				try {
					validateUploadMetadata(draft.title, draft.tags, this.readGenres());
					if (!draft.cover) {
						throw new Error('A cover is required.');
					}

					const audio = describeUploadFile(draft.audio, 'audio');
					const picture = describeUploadFile(draft.cover, 'picture');
					const startedAt = Date.now();
					const reservation = parseUploadReservation(
						await this.postJson(
							'/api/uploads/reserve',
							{
								audioFileType: audio.extension,
								audioContentType: audio.contentType,
								expectedAudioSizeBytes: audio.sizeBytes,
								pictureFileType: picture.extension,
								pictureContentType: picture.contentType,
								expectedPictureSizeBytes: picture.sizeBytes
							},
							abortController.signal
						)
					);

					await uploadToStorage(
						this.request,
						reservation.audioUploadUrl,
						draft.audio,
						reservation.audioContentType,
						abortController.signal
					);
					await uploadToStorage(
						this.request,
						reservation.pictureUploadUrl,
						draft.cover,
						reservation.pictureContentType,
						abortController.signal
					);
					if (Date.now() >= startedAt + reservation.expiresInSeconds * 1000) {
						throw new Error('The upload reservation expired.');
					}

					// A lost confirmation response may already have committed the track.
					this.updateDraft(draft.id, { isCreationUncertain: true });
					const track = await this.postJson(
						'/api/uploads/confirm',
						{
							title: draft.title.trim(),
							tags: draft.tags,
							isExplicit: draft.isExplicit,
							audioIntentId: reservation.audioIntentId,
							pictureIntentId: reservation.pictureIntentId
						},
						abortController.signal
					);
					if (
						!track ||
						typeof track !== 'object' ||
						!('id' in track) ||
						typeof track.id !== 'string'
					) {
						throw new Error('Track creation could not be verified.');
					}

					this.updateDraft(draft.id, {
						stage: 'uploaded',
						trackId: track.id,
						isCreationUncertain: false
					});
				} catch (failure) {
					if (!this.disposed) {
						this.updateDraft(draft.id, {
							stage: 'failed',
							error:
								failure instanceof Error ? failure.message : 'The upload could not be completed.',
							// The server rejected it, so nothing was created.
							...(failure instanceof MutationError && !failure.isUncertain
								? { isCreationUncertain: false }
								: {})
						});
					}

					break;
				}
			}
		} finally {
			this.abortController = null;
			if (!this.disposed) {
				this.isUploading = false;
			}
		}
	}

	dispose() {
		this.disposed = true;
		this.abortController?.abort();
		this.drafts.forEach((draft) => {
			if (draft.coverSrc) {
				URL.revokeObjectURL(draft.coverSrc);
			}
		});
	}
}
