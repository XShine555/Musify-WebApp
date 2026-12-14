import { describe, expect, it } from 'vitest';

import { isApiUserId, isUuid } from '#lib/data/ids';

describe('id validation', () => {
	it('accepts only well formed UUIDs', () => {
		expect(isUuid('0b9f5e1c-6a4d-4c1e-9f0a-3d2b7c8e9a10')).toBe(true);
		expect(isUuid('0B9F5E1C-6A4D-4C1E-9F0A-3D2B7C8E9A10')).toBe(true);
		expect(isUuid('0b9f5e1c-6a4d-4c1e-9f0a-3d2b7c8e9a1')).toBe(false);
		expect(isUuid('0b9f5e1c-6a4d-4c1e-9f0a-3d2b7c8e9a10 ')).toBe(false);
		expect(isUuid('not-a-guid')).toBe(false);
		expect(isUuid(undefined)).toBe(false);
		expect(isUuid(12)).toBe(false);
	});

	it('keeps user ids inside the positive 64-bit range', () => {
		expect(isApiUserId('1')).toBe(true);
		expect(isApiUserId('9223372036854775807')).toBe(true);
		expect(isApiUserId('9223372036854775808')).toBe(false);
		expect(isApiUserId('9999999999999999999')).toBe(false);
		expect(isApiUserId('10000000000000000000')).toBe(false);
		expect(isApiUserId('0')).toBe(false);
		expect(isApiUserId('007')).toBe(false);
		expect(isApiUserId('-5')).toBe(false);
		expect(isApiUserId('1.5')).toBe(false);
		expect(isApiUserId(7)).toBe(false);
	});
});
