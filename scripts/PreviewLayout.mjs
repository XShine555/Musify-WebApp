import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { createServer } from 'vite';

const ScriptsDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectDirectory = path.dirname(ScriptsDirectory);

process.env.HOME_LAYOUT_PREVIEW = 'true';

const server = await createServer({
	root: projectDirectory,
	mode: 'development',
	server: {
		host: '127.0.0.1',
		port: 5184,
		strictPort: true,
		watch: { usePolling: true, interval: 500 },
		fs: { allow: [projectDirectory] }
	}
});

await server.listen();
server.printUrls();
console.log(
	'Application Home: illustrative data without a session; real API data after authentication.'
);

async function stopPreview() {
	await server.close();
	process.exit(0);
}

process.once('SIGINT', stopPreview);
process.once('SIGTERM', stopPreview);
