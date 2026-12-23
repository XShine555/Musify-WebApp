import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => ({
	server: { port: 5174, strictPort: true, allowedHosts: ['host.docker.internal'] },
	preview: { port: 4174, strictPort: true },
	plugins: [
		sveltekit({
			paths: {
				origin:
					mode === 'test' ? undefined : loadEnv(mode, process.cwd(), 'APP_').APP_ORIGIN || undefined
			},
			// The media gateway, which streams the audio, and the storage that receives uploads are other
			// origins, named by the API in each answer, so they cannot be listed when the app is built.
			// Forms are not limited either: logging out redirects one to the identity provider.
			csp: {
				directives: {
					'default-src': ['self'],
					'script-src': ['self'],
					// Svelte writes style attributes, and creates a style element for its transitions.
					'style-src': ['self', 'unsafe-inline'],
					'img-src': ['self', 'data:', 'blob:'],
					'font-src': ['self'],
					'media-src': ['self', 'http:', 'https:'],
					'connect-src': ['self', 'http:', 'https:'],
					'object-src': ['none'],
					'base-uri': ['self'],
					'frame-ancestors': ['none']
				}
			},
			compilerOptions: {
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter: adapter()
		})
	]
}));
