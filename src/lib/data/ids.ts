const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const API_USER_ID_PATTERN = /^[1-9]\d{0,18}$/;
const MAX_API_USER_ID = 9223372036854775807n;

/** Checks the id format the API uses for tracks, albums, playlists, devices and upload intents. */
export function isUuid(value: unknown): value is string {
	return typeof value === 'string' && UUID_PATTERN.test(value);
}

/** Checks a user id: a positive 64-bit integer sent as a string and never converted to a number. */
export function isApiUserId(value: unknown): value is string {
	return (
		typeof value === 'string' && API_USER_ID_PATTERN.test(value) && BigInt(value) <= MAX_API_USER_ID
	);
}
