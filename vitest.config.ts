import { fileURLToPath } from 'node:url';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vitest/config';

const EFFECT_TESTS = 'tests/**/*.svelte.test.ts';
// Where SvelteKit points `$app`, so that tests can replace its modules.
const SVELTEKIT_APP = fileURLToPath(
	new URL('./node_modules/@sveltejs/kit/src/runtime/app', import.meta.url)
);

export default defineConfig({
	// Compiles the runes of `.svelte.ts` modules that tests exercise directly.
	plugins: [svelte({ configFile: false })],
	test: {
		projects: [
			{
				extends: true,
				test: {
					name: 'server',
					environment: 'node',
					include: ['tests/**/*.test.ts'],
					exclude: [EFFECT_TESTS]
				}
			},
			{
				// Effects only run in modules compiled for the browser.
				extends: true,
				resolve: { conditions: ['browser'], alias: { $app: SVELTEKIT_APP } },
				test: {
					name: 'effects',
					environment: './tests/support/browser-environment.ts',
					include: [EFFECT_TESTS]
				}
			}
		]
	}
});
