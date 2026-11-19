import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectDirectory = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const args = process.argv.slice(2);
const demo = args.includes('--demo');
const viteArgs = args.filter((arg) => arg !== '--demo');

const env = { ...process.env };
if (demo) {
	env.DEMO = 'true';
	console.log('Demo mode: illustrative data without a session.');
} else {
	delete env.DEMO;
}

const viteBin = path.join(projectDirectory, 'node_modules', 'vite', 'bin', 'vite.js');
const child = spawn(process.execPath, [viteBin, 'dev', ...viteArgs], {
	cwd: projectDirectory,
	env,
	stdio: 'inherit'
});

for (const signal of ['SIGINT', 'SIGTERM']) {
	process.on(signal, () => child.kill(signal));
}

child.on('exit', (code) => process.exit(code ?? 0));
