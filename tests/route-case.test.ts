import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { ROUTE_PATTERNS, resolveRouteCase } from '#lib/utils/route-case';

const ROUTES_DIRECTORY = join(import.meta.dirname, '..', 'src', 'routes');
const ROUTE_FILE = /^\+(page|server)\.(svelte|ts)$/;

function listRoutePatterns(directory: string, segments: string[]): string[] {
	const entries = readdirSync(directory, { withFileTypes: true });
	const patterns = entries.some((entry) => entry.isFile() && ROUTE_FILE.test(entry.name))
		? [segments.join('/')]
		: [];

	for (const entry of entries) {
		if (!entry.isDirectory()) {
			continue;
		}

		const isGroup = /^\(.+\)$/.test(entry.name);
		const isParameter = /^\[.+\]$/.test(entry.name);
		const segment = isParameter ? '*' : entry.name;
		const nested = isGroup ? segments : [...segments, segment];
		patterns.push(...listRoutePatterns(join(directory, entry.name), nested));
	}

	return patterns;
}

describe('case-insensitive route matching', () => {
	it('lists every route in src/routes and nothing else', () => {
		const actual = listRoutePatterns(ROUTES_DIRECTORY, [])
			.filter((pattern) => pattern !== '')
			.sort();
		const listed = ROUTE_PATTERNS.map((pattern) =>
			pattern.map((segment) => segment ?? '*').join('/')
		).sort();

		expect(listed).toEqual(actual);
	});

	it('lowercases static segments but keeps parameter values', () => {
		expect(resolveRouteCase('/Admin/Songs')).toBe('/admin/songs');
		expect(resolveRouteCase('/Playlists/AbC-1/')).toBe('/playlists/AbC-1/');
		expect(resolveRouteCase('/API/Admin/Songs/Id-1/Deletion')).toBe(
			'/api/admin/Songs/Id-1/deletion'
		);
	});

	it('prefers a static route over a parameter route', () => {
		expect(resolveRouteCase('/api/tracks/Upload-Picture')).toBe('/api/tracks/upload-picture');
		expect(resolveRouteCase('/albums/Create')).toBe('/albums/create');
	});

	it('does not match unknown paths', () => {
		expect(resolveRouteCase('/missing')).toBeNull();
	});
});
