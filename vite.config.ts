import adapter from '@sveltejs/adapter-node';
import tailwindcss from '@tailwindcss/vite';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => ({
	server: { port: 5174, strictPort: true, allowedHosts: ['host.docker.internal'] },
	preview: { port: 4174, strictPort: true },
	plugins: [
		tailwindcss(),
		sveltekit({
			paths: {
				origin:
					mode === 'test' ? undefined : loadEnv(mode, process.cwd(), 'APP_').APP_ORIGIN || undefined
			},
			compilerOptions: {
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			files: { src: 'Src' },
			adapter: adapter()
		})
	]
}));
