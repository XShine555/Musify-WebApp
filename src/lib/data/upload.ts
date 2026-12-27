import type { components } from '#lib/api/schema';
import { createGuard, isListOf, isNonnegativeNumber, isText } from '#lib/data/guards';
import { isUuid } from '#lib/data/ids';
import {
	MAX_AUDIO_SIZE_MEGABYTES,
	MAX_COVER_SIZE_MEGABYTES,
	MAX_TITLE_LENGTH_CHARACTERS
} from '#lib/data/limits';

export type Genre = components['schemas']['Genre'];
export type GenreOption = components['schemas']['AvailableGenreResponse'];
type UploadReservation = Pick<
	components['schemas']['TrackUploadUrlsResponse'],
	| 'audioIntentId'
	| 'pictureIntentId'
	| 'audioUploadUrl'
	| 'pictureUploadUrl'
	| 'audioContentType'
	| 'pictureContentType'
> & {
	expiresInSeconds: number;
	pictureUploadUrl: string;
	pictureIntentId: string;
	pictureContentType: string;
};

// Every genre of the contract, in its order: the compiler rejects a missing or unknown one.
const GENRE_SET: Record<Genre, true> = {
	Pop: true,
	Rock: true,
	HipHop: true,
	RnB: true,
	Jazz: true,
	Blues: true,
	Classical: true,
	Electronic: true,
	House: true,
	Techno: true,
	Trance: true,
	Dubstep: true,
	DrumAndBass: true,
	Metal: true,
	Punk: true,
	Reggae: true,
	Reggaeton: true,
	Country: true,
	Folk: true,
	Indie: true,
	KPop: true,
	Latin: true,
	Soul: true,
	Funk: true,
	Ambient: true,
	Lofi: true,
	AcidJazz: true,
	Alternative: true,
	AlternativeRock: true,
	Atmospheric: true,
	BluesRock: true,
	BossaNova: true,
	Breakbeat: true,
	Celtic: true,
	Chanson: true,
	Chillout: true,
	Choir: true,
	ClassicRock: true,
	Club: true,
	Contemporary: true,
	Dance: true,
	DarkAmbient: true,
	Darkwave: true,
	DeepHouse: true,
	Disco: true,
	Downtempo: true,
	Dub: true,
	EasyListening: true,
	Edm: true,
	Electronica: true,
	Electropop: true,
	Ethno: true,
	Eurodance: true,
	Experimental: true,
	Fusion: true,
	Groove: true,
	Grunge: true,
	Hard: true,
	HardRock: true,
	Idm: true,
	Improvisation: true,
	Industrial: true,
	InstrumentalPop: true,
	InstrumentalRock: true,
	JazzFusion: true,
	Lounge: true,
	Medieval: true,
	Minimal: true,
	NewAge: true,
	NewWave: true,
	Orchestral: true,
	PopFolk: true,
	PopRock: true,
	PostRock: true,
	Progressive: true,
	Psychedelic: true,
	PunkRock: true,
	Rap: true,
	RockAndRoll: true,
	SingerSongwriter: true,
	Soundtrack: true,
	Swing: true,
	Symphonic: true,
	Synthpop: true,
	TripHop: true,
	World: true,
	WorldFusion: true
};

/** The genres of the contract this app was built with, for filters. */
export const GENRES = Object.keys(GENRE_SET).filter(isGenre);

const BYTES_PER_MEGABYTE = 1024 * 1024;

const AUDIO_TYPES: Record<string, string> = {
	mp3: 'audio/mpeg',
	m4a: 'audio/mp4',
	aac: 'audio/aac',
	wav: 'audio/wav',
	flac: 'audio/flac',
	ogg: 'audio/ogg',
	oga: 'audio/ogg',
	opus: 'audio/opus',
	wma: 'audio/x-ms-wma',
	aiff: 'audio/aiff',
	aif: 'audio/aiff'
};
const PICTURE_TYPES: Record<string, string> = {
	jpg: 'image/jpeg',
	jpeg: 'image/jpeg',
	png: 'image/png',
	webp: 'image/webp'
};

/** Accepts only an http(s) storage URL with no credentials or fragment. */
function isSafeUploadUrl(value: unknown): value is string {
	if (typeof value !== 'string') {
		return false;
	}

	try {
		const url = new URL(value);

		return (
			['https:', 'http:'].includes(url.protocol) && !url.username && !url.password && !url.hash
		);
	} catch {
		return false;
	}
}

function fileExtension(name: string) {
	return name.slice(name.lastIndexOf('.') + 1).toLowerCase();
}

export type UploadFileDescription = { extension: string; contentType: string; sizeBytes: number };

export function describeUploadFile(
	file: Pick<File, 'name' | 'size'>,
	kind: 'audio' | 'picture'
): UploadFileDescription {
	const extension = fileExtension(file.name);
	const types = kind === 'audio' ? AUDIO_TYPES : PICTURE_TYPES;
	const contentType = Object.hasOwn(types, extension) ? types[extension] : undefined;

	if (!contentType || !Number.isSafeInteger(file.size) || file.size <= 0) {
		throw new Error(
			kind === 'audio'
				? 'Choose a non-empty MP3, M4A, AAC, WAV, FLAC, OGG, OPUS, WMA or AIFF file.'
				: 'Choose a non-empty JPEG, PNG or WebP cover.'
		);
	}

	if (kind === 'picture' && file.size > MAX_COVER_SIZE_MEGABYTES * BYTES_PER_MEGABYTE) {
		throw new Error(`The cover must not exceed ${MAX_COVER_SIZE_MEGABYTES} MB.`);
	}

	// Several songs are chosen at once, so the message says which one is too large.
	if (kind === 'audio' && file.size > MAX_AUDIO_SIZE_MEGABYTES * BYTES_PER_MEGABYTE) {
		throw new Error(
			`"${file.name}" is too large. Each song must not exceed ${MAX_AUDIO_SIZE_MEGABYTES} MB.`
		);
	}

	return { extension, contentType, sizeBytes: file.size };
}

export function isGenre(value: unknown): value is Genre {
	return typeof value === 'string' && Object.hasOwn(GENRE_SET, value);
}

/**
 * Accepts any genre name. The API decides which genres exist, so one added after this build can
 * still be offered and saved; `validateUploadGenres` checks the names against the API's list.
 */
export function isGenreName(value: unknown): value is Genre {
	return isText(value);
}

const isGenreOption = createGuard<GenreOption>({
	genre: isGenreName,
	incompatibleWith: isListOf(isGenreName)
});

export function parseGenreOptions(value: unknown): GenreOption[] {
	if (!isListOf(isGenreOption)(value)) {
		throw new Error('Invalid available genres.');
	}

	return value;
}

export function validateUploadMetadata(
	title: string,
	tags: readonly Genre[],
	options: readonly GenreOption[]
): void {
	if (!title.trim() || title.trim().length > MAX_TITLE_LENGTH_CHARACTERS) {
		throw new Error(`A title of up to ${MAX_TITLE_LENGTH_CHARACTERS} characters is required.`);
	}

	validateUploadGenres(tags, options);
}

export function canAddGenre(
	selected: readonly string[],
	option: GenreOption,
	options: readonly GenreOption[]
): boolean {
	return (
		!selected.includes(option.genre) &&
		!option.incompatibleWith.some((genre) => selected.includes(genre)) &&
		!options.some(
			(other) => selected.includes(other.genre) && other.incompatibleWith.includes(option.genre)
		)
	);
}

export function validateUploadGenres(
	tags: readonly Genre[],
	options: readonly GenreOption[]
): void {
	if (
		!tags.length ||
		new Set(tags).size !== tags.length ||
		!tags.every((tag) => options.some((option) => option.genre === tag))
	) {
		throw new Error('Choose at least one available genre.');
	}

	for (const tag of tags) {
		if (
			options
				.find((option) => option.genre === tag)
				?.incompatibleWith.some((other) => tags.includes(other))
		) {
			throw new Error('The selected genres cannot be combined.');
		}
	}
}

export function parseUploadReservation(value: unknown): UploadReservation {
	if (!value || typeof value !== 'object') {
		throw new Error('Invalid upload reservation.');
	}

	const reservation = value as Partial<UploadReservation>;

	if (
		!isUuid(reservation.audioIntentId) ||
		!isUuid(reservation.pictureIntentId) ||
		!Object.values(AUDIO_TYPES).includes(String(reservation.audioContentType)) ||
		!Object.values(PICTURE_TYPES).includes(String(reservation.pictureContentType))
	) {
		throw new Error('Invalid upload reservation.');
	}

	const expiresInSeconds = Number(reservation.expiresInSeconds);
	if (!Number.isFinite(expiresInSeconds) || expiresInSeconds <= 0) {
		throw new Error('Invalid upload expiration.');
	}

	if (
		!isSafeUploadUrl(reservation.audioUploadUrl) ||
		!isSafeUploadUrl(reservation.pictureUploadUrl)
	) {
		throw new Error('Invalid storage upload URL.');
	}

	return {
		audioIntentId: reservation.audioIntentId,
		pictureIntentId: reservation.pictureIntentId,
		audioUploadUrl: String(reservation.audioUploadUrl),
		pictureUploadUrl: String(reservation.pictureUploadUrl),
		audioContentType: String(reservation.audioContentType),
		pictureContentType: String(reservation.pictureContentType),
		expiresInSeconds
	};
}

export type CoverReservation = {
	intentId: string;
	contentType: string;
	expiresInSeconds: number;
	uploadUrl: string;
};

/** A place reserved in storage for a cover: the API returns it and the browser uploads to it. */
export const isCoverReservation = createGuard<CoverReservation>({
	intentId: isUuid,
	contentType: isText,
	expiresInSeconds: (value): value is number => isNonnegativeNumber(value) && value > 0,
	uploadUrl: isSafeUploadUrl
});
