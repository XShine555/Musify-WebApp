import { MAX_TITLE_LENGTH_CHARACTERS } from '#lib/data/limits';
import {
	describeUploadFile,
	parseUploadReservation,
	validateUploadGenres,
	validateUploadMetadata
} from '#lib/data/upload';
import type { Genre, GenreOption } from '#lib/data/upload';
import { uploadToStorage } from '#lib/upload/storage';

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

/** The server answered that it did not perform the operation, so nothing was created. */
class UploadRejectedError extends Error {}

type DraftChanges = Pick<UploadDraft, 'title' | 'cover' | 'tags' | 'isExplicit'>;
type UploadState = { drafts: readonly UploadDraft[]; isUploading: boolean };

export function isDraftReady(draft: UploadDraft) {
	return draft.stage === 'draft' && Boolean(draft.title.trim() && draft.cover && draft.tags.length);
}

export function uploadStatus(draft: UploadDraft): {
	label: string;
	tone: 'incomplete' | 'ready' | 'uploading' | 'uploaded';
} {
	if (draft.stage === 'uploaded') {
		return { label: 'Uploaded', tone: 'uploaded' };
	}

	if (draft.stage === 'uploading') {
		return { label: 'Uploading', tone: 'uploading' };
	}

	if (draft.stage === 'failed') {
		return { label: 'Need info', tone: 'incomplete' };
	}

	const missingCover = !draft.cover;
	const missingGenres = !draft.tags.length;
	const missingTitle = !draft.title.trim();
	const missingCount = Number(missingCover) + Number(missingGenres) + Number(missingTitle);

	if (!missingCount) {
		return { label: 'Ready', tone: 'ready' };
	}

	if (missingCount > 1 || missingTitle) {
		return { label: 'Need info', tone: 'incomplete' };
	}

	return { label: missingCover ? 'Need cover' : 'Need genres', tone: 'incomplete' };
}

export class UploadController {
	private state: UploadState = { drafts: [], isUploading: false };
	private listeners = new Set<(state: UploadState) => void>();
	private abortController: AbortController | null = null;
	private disposed = false;

	constructor(
		private request: typeof fetch,
		private genres: readonly GenreOption[],
		private isIllustrative = false
	) {}

	/** The offered genres arrive after the page. */
	setGenres(genres: readonly GenreOption[]) {
		this.genres = genres;
	}

	subscribe(listener: (state: UploadState) => void) {
		this.listeners.add(listener);
		listener(this.state);

		return () => {
			this.listeners.delete(listener);
		};
	}

	private publish(patch: Partial<UploadState>) {
		this.state = { ...this.state, ...patch };
		this.listeners.forEach((listener) => listener(this.state));
	}

	private updateDraft(id: string, patch: Partial<UploadDraft>) {
		this.publish({
			drafts: this.state.drafts.map((draft) => (draft.id === id ? { ...draft, ...patch } : draft))
		});
	}

	addFiles(files: readonly File[]) {
		if (this.disposed || this.state.isUploading) {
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

		this.publish({ drafts: [...this.state.drafts, ...drafts] });
	}

	saveDraft(id: string, changes: DraftChanges) {
		const draft = this.state.drafts.find((draft) => draft.id === id);
		if (
			this.disposed ||
			this.state.isUploading ||
			draft?.isCreationUncertain ||
			(draft?.stage !== 'draft' && draft?.stage !== 'failed')
		) {
			return;
		}

		if (changes.title.trim().length > MAX_TITLE_LENGTH_CHARACTERS) {
			throw new Error(`The title must not exceed ${MAX_TITLE_LENGTH_CHARACTERS} characters.`);
		}

		if (changes.tags.length) {
			validateUploadGenres(changes.tags, this.genres);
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
		const draft = this.state.drafts.find((draft) => draft.id === id);
		if (this.disposed || this.state.isUploading || !draft) {
			return;
		}

		if (draft.coverSrc) {
			URL.revokeObjectURL(draft.coverSrc);
		}

		this.publish({ drafts: this.state.drafts.filter((draft) => draft.id !== id) });
	}

	private async postJson(path: string, body: unknown, signal: AbortSignal): Promise<unknown> {
		const response = await this.request(path, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(body),
			signal,
			cache: 'no-store'
		});
		if (!response.ok) {
			const message = `The upload operation failed (${response.status}).`;

			throw response.status < 500 ? new UploadRejectedError(message) : new Error(message);
		}

		return response.json();
	}

	async uploadAll() {
		const drafts = this.state.drafts.filter((draft) => draft.stage !== 'uploaded');
		if (
			this.disposed ||
			this.isIllustrative ||
			this.state.isUploading ||
			!drafts.length ||
			!drafts.every(isDraftReady)
		) {
			return;
		}

		const abortController = new AbortController();
		this.abortController = abortController;
		this.publish({ isUploading: true });

		try {
			for (const draft of drafts) {
				if (this.disposed) {
					return;
				}

				this.updateDraft(draft.id, { stage: 'uploading', error: undefined });

				try {
					validateUploadMetadata(draft.title, draft.tags, this.genres);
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
							...(failure instanceof UploadRejectedError ? { isCreationUncertain: false } : {})
						});
					}

					break;
				}
			}
		} finally {
			this.abortController = null;
			if (!this.disposed) {
				this.publish({ isUploading: false });
			}
		}
	}

	dispose() {
		this.disposed = true;
		this.abortController?.abort();
		this.state.drafts.forEach((draft) => {
			if (draft.coverSrc) {
				URL.revokeObjectURL(draft.coverSrc);
			}
		});
		this.listeners.clear();
	}
}
