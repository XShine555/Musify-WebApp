import type { components } from '#lib/api/schema';
import { isUuid } from '#lib/data/ids';
import { MAX_TITLE_LENGTH_CHARACTERS } from '#lib/data/limits';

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

// The order of the original catalog first; the backend added the rest with its music classifier genres.
export const GENRES = [
	'Pop',
	'Rock',
	'HipHop',
	'RnB',
	'Jazz',
	'Blues',
	'Classical',
	'Electronic',
	'House',
	'Techno',
	'Trance',
	'Dubstep',
	'DrumAndBass',
	'Metal',
	'Punk',
	'Reggae',
	'Reggaeton',
	'Country',
	'Folk',
	'Indie',
	'KPop',
	'Latin',
	'Soul',
	'Funk',
	'Ambient',
	'Lofi',
	'AcidJazz',
	'Alternative',
	'AlternativeRock',
	'Atmospheric',
	'BluesRock',
	'BossaNova',
	'Breakbeat',
	'Celtic',
	'Chanson',
	'Chillout',
	'Choir',
	'ClassicRock',
	'Club',
	'Contemporary',
	'Dance',
	'DarkAmbient',
	'Darkwave',
	'DeepHouse',
	'Disco',
	'Downtempo',
	'Dub',
	'EasyListening',
	'Edm',
	'Electronica',
	'Electropop',
	'Ethno',
	'Eurodance',
	'Experimental',
	'Fusion',
	'Groove',
	'Grunge',
	'Hard',
	'HardRock',
	'Idm',
	'Improvisation',
	'Industrial',
	'InstrumentalPop',
	'InstrumentalRock',
	'JazzFusion',
	'Lounge',
	'Medieval',
	'Minimal',
	'NewAge',
	'NewWave',
	'Orchestral',
	'PopFolk',
	'PopRock',
	'PostRock',
	'Progressive',
	'Psychedelic',
	'PunkRock',
	'Rap',
	'RockAndRoll',
	'SingerSongwriter',
	'Soundtrack',
	'Swing',
	'Symphonic',
	'Synthpop',
	'TripHop',
	'World',
	'WorldFusion'
] as const satisfies readonly Genre[];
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
export function isSafeUploadUrl(value: unknown): value is string {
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

	return { extension, contentType, sizeBytes: file.size };
}

export function isGenre(value: unknown): value is Genre {
	return typeof value === 'string' && GENRES.some((genre) => genre === value);
}

export function parseGenreOptions(value: unknown): GenreOption[] {
	if (!Array.isArray(value)) {
		throw new Error('Invalid available genres.');
	}

	return value.map((option) => {
		if (
			!option ||
			!isGenre(option.genre) ||
			!Array.isArray(option.incompatibleWith) ||
			!option.incompatibleWith.every(isGenre)
		) {
			throw new Error('Invalid available genres.');
		}

		return { genre: option.genre, incompatibleWith: [...option.incompatibleWith] };
	});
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
