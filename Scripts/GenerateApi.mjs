import { spawnSync } from 'node:child_process';
import { loadEnvFile } from 'node:process';

try {
	loadEnvFile('.env');
} catch (error) {
	if (error.code !== 'ENOENT') {
		throw error;
	}
}

const baseUrl = process.env.API_BASE_URL || 'http://localhost:5111';
const schemaUrl = new URL(`${baseUrl.replace(/\/+$/, '')}/openapi/v1.json`);
if (!['http:', 'https:'].includes(schemaUrl.protocol)) {
	throw new Error('API_BASE_URL must use HTTP(S).');
}

if (!process.env.npm_execpath) {
	throw new Error('Run this script with npm run gen:api.');
}

const result = spawnSync(
	process.execPath,
	[
		process.env.npm_execpath,
		'exec',
		'--yes',
		'--package=openapi-typescript@7.13.0',
		'--package=typescript@5.9.3',
		'--',
		'openapi-typescript',
		schemaUrl.href,
		'-o',
		'Src/lib/api/schema.d.ts'
	],
	{ stdio: 'inherit' }
);
if (result.error) {
	throw result.error;
}

process.exitCode = result.status ?? 1;
