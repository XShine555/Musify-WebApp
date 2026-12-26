import type { Environment } from 'vitest/runtime';

/**
 * Compiles Svelte modules for the browser, where effects run; on the server they do not. It has no
 * DOM, so it serves the logic in `.svelte.ts` modules, not components.
 */
export default {
	name: 'browser-modules',
	viteEnvironment: 'client',
	setup: () => ({ teardown: () => {} })
} satisfies Environment;
