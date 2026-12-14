export function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Accepts the number or numeric string the API uses for counts and page numbers. */
export function isNonnegativeInteger(value: unknown): boolean {
	if (typeof value !== 'number' && typeof value !== 'string') {
		return false;
	}

	if (typeof value === 'string' && !/^\d+$/.test(value)) {
		return false;
	}

	return Number.isSafeInteger(Number(value)) && Number(value) >= 0;
}

/** Converts a count the API sent as a number or numeric string; throws when it is neither. */
export function parseCount(value: unknown): number {
	if (!isNonnegativeInteger(value)) {
		throw new Error('Invalid count.');
	}

	return Number(value);
}
