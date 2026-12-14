import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	// Compiles the runes of `.svelte.ts` modules that tests exercise directly.
	plugins: [svelte({ configFile: false })],
	test: { environment: 'node', include: ['tests/**/*.test.ts'] }
});
