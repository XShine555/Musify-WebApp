export type Guard<T> = (value: unknown) => value is T;

export function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Accepts the number or numeric string the API uses for counts and page numbers. */
export function isNonnegativeInteger(value: unknown): value is number | string {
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

export function isString(value: unknown): value is string {
	return typeof value === 'string';
}

/** A string with something to show. */
export function isText(value: unknown): value is string {
	return typeof value === 'string' && value.trim() !== '';
}

export function isBoolean(value: unknown): value is boolean {
	return typeof value === 'boolean';
}

/** A page number or size, which starts at 1. */
export function isPositiveInteger(value: unknown): value is number {
	return typeof value === 'number' && Number.isSafeInteger(value) && value >= 1;
}

export function isNonnegativeNumber(value: unknown): value is number {
	return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

export function isOneOf<T extends string>(values: readonly T[]): Guard<T> {
	return (value): value is T => values.some((candidate) => candidate === value);
}

export function isListOf<T>(isItem: Guard<T>): Guard<T[]> {
	return (value): value is T[] => Array.isArray(value) && value.every(isItem);
}

export function isOptional<T>(isValue: Guard<T>): Guard<T | undefined> {
	return (value): value is T | undefined => value === undefined || isValue(value);
}

export function isNullable<T>(isValue: Guard<T>): Guard<T | null> {
	return (value): value is T | null => value === null || isValue(value);
}

/** The check of an object type, which can also name the field that fails. */
type ObjectGuard<T> = Guard<T> & { findInvalidField: (value: object) => string | undefined };

/** Builds the check of an object type from one check per field: the compiler rejects a missing one. */
export function createGuard<T extends object>(fields: {
	[Key in keyof T]-?: Guard<T[Key]>;
}): ObjectGuard<T> {
	const checks: [string, (value: unknown) => boolean][] = Object.entries(fields);

	const findInvalidField = (value: object) =>
		checks.find(([key, isValid]) => !isValid(Reflect.get(value, key)))?.[0];

	const isValidObject = (value: unknown): value is T =>
		isRecord(value) && findInvalidField(value) === undefined;

	return Object.assign(isValidObject, { findInvalidField });
}

/**
 * Returns what a conversion of API data built once it passes the check of its type. The browser
 * checks this app's own responses with the same guard, so a type has one definition.
 */
export function requireValid<T extends object>(
	isValid: ObjectGuard<T>,
	value: { [Key in keyof T]: unknown },
	name: string
): T {
	if (!isValid(value)) {
		throw new Error(
			`Musify returned an invalid ${name}: check ${isValid.findInvalidField(value)}.`
		);
	}

	return value;
}

/** Reads a number the API may send as a numeric string; anything else becomes `NaN`. */
export function toNumber(value: unknown): number {
	return typeof value === 'number' || isText(value) ? Number(value) : NaN;
}
