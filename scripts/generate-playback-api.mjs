import { spawnSync, execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync, rmdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const baseUrl = process.env.API_BASE_URL || 'http://localhost:5111';
const response = await fetch(`${baseUrl.replace(/\/+$/, '')}/openapi/v1.json`);
if (!response.ok) {
	throw new Error('Could not load the playback API contract.');
}

const schema = await response.json();
schema.paths = Object.fromEntries(
	Object.entries(schema.paths).filter(
		([path]) => path.startsWith('/PlayBack/') || path === '/tracks/{id}/stream'
	)
);
if (!Object.keys(schema.paths).length) {
	throw new Error('The API does not expose playback endpoints.');
}

const referencedSchemas = new Set();
function visit(value) {
	if (!value || typeof value !== 'object') {
		return;
	}

	if (typeof value.$ref === 'string' && value.$ref.startsWith('#/components/schemas/')) {
		const name = value.$ref.slice('#/components/schemas/'.length);
		if (!referencedSchemas.has(name)) {
			referencedSchemas.add(name);
			visit(schema.components.schemas[name]);
		}
	}

	for (const child of Object.values(value)) {
		visit(child);
	}
}

visit(schema.paths);
schema.components.schemas = Object.fromEntries(
	Object.entries(schema.components.schemas).filter(([name]) => referencedSchemas.has(name))
);

// Keep this additive contract separate while the existing web API snapshot has unrelated drift.
const temporaryDirectory = mkdtempSync(join(tmpdir(), 'musify-playback-api-'));
try {
	const input = join(temporaryDirectory, 'OpenApi.json');
	writeFileSync(input, JSON.stringify(schema));
	const npmPath =
		process.env.npm_execpath ||
		execFileSync('where.exe', ['npm.cmd'], { encoding: 'utf8' })
			.trim()
			.split(/\r?\n/)[0]
			.replace(/npm\.cmd$/i, 'node_modules/npm/bin/npm-cli.js');
	const result = spawnSync(
		process.execPath,
		[
			npmPath,
			'exec',
			'--yes',
			'--package=openapi-typescript@7.13.0',
			'--package=typescript@5.9.3',
			'--',
			'openapi-typescript',
			input,
			'-o',
			'src/lib/api/playback-schema.d.ts'
		],
		{ stdio: 'inherit' }
	);
	if (result.error) {
		throw result.error;
	}

	process.exitCode = result.status ?? 1;
} finally {
	rmSync(join(temporaryDirectory, 'OpenApi.json'), { force: true });
	rmdirSync(temporaryDirectory);
}
