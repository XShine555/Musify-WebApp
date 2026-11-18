import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourceRoots = ['Src', 'Tests', 'Scripts'];
const sourceExtensions = new Set(['.css', '.js', '.mjs', '.svelte', '.ts']);
const styleExtensions = new Set(['.css', '.svelte']);
const optionalForwardedHookTargets = new Map([
	[
		'Src/lib/components/ui/EmptyState.svelte',
		new Map([
			['--musify-empty-state-action-min-height', '--musify-button-min-height'],
			['--musify-empty-state-action-height', '--musify-button-height']
		])
	]
]);

async function listFiles(directory) {
	const entries = await readdir(directory, { withFileTypes: true });
	const nestedFiles = await Promise.all(
		entries.map(async (entry) => {
			const entryPath = path.join(directory, entry.name);
			if (entry.isDirectory()) {
				return listFiles(entryPath);
			}

			return sourceExtensions.has(path.extname(entry.name)) ? [entryPath] : [];
		})
	);

	return nestedFiles.flat();
}

function stripComments(source) {
	return source
		.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\r\n]/g, ' '))
		.replace(/<!--([\s\S]*?)-->/g, (comment) => comment.replace(/[^\r\n]/g, ' '));
}

function collectCustomPropertyDefinitions(source) {
	const definitions = new Map();
	const pattern = /(--musify-[\w-]+)\s*:/g;
	let match;

	while ((match = pattern.exec(source))) {
		if (!definitions.has(match[1])) {
			definitions.set(match[1], match.index);
		}
	}

	return definitions;
}

function collectStyleSources(filePath, source) {
	if (path.extname(filePath) === '.css') {
		return [{ source, offset: 0, kind: 'stylesheet' }];
	}

	const styleBlocks = [...source.matchAll(/<style(?:\s[^>]*)?>([\s\S]*?)<\/style>/g)].map(
		(match) => ({
			source: match[1],
			offset: match.index + match[0].indexOf(match[1]),
			kind: 'stylesheet'
		})
	);
	const inlineStyles = [...source.matchAll(/\bstyle\s*=\s*(["'])([\s\S]*?)\1/g)].map((match) => ({
		source: match[2],
		offset: match.index + match[0].indexOf(match[2]),
		kind: 'inline'
	}));

	return [...styleBlocks, ...inlineStyles];
}

function isKnownOptionalForwardedHook(relativePath, styleSource, variableName) {
	if (styleSource.kind !== 'inline') {
		return false;
	}

	const targetProperty = optionalForwardedHookTargets.get(relativePath)?.get(variableName);
	if (!targetProperty) {
		return false;
	}

	const declarations = new Map();
	for (const declaration of styleSource.source.split(';')) {
		const separator = declaration.indexOf(':');
		if (separator === -1) {
			continue;
		}

		const property = declaration.slice(0, separator).trim();
		const value = declaration.slice(separator + 1).trim();
		declarations.set(property, value);
	}

	const targetValue = declarations.get(targetProperty);
	const forwardedSource = targetValue?.match(/^var\(\s*(--musify-[\w-]+)\s*\)$/)?.[1];

	// Button supplies size-specific fallbacks for these optional EmptyState action dimensions.
	return forwardedSource === variableName;
}

function collectVariableReferences(source) {
	const references = [];
	let searchIndex = 0;

	while (searchIndex < source.length) {
		const functionIndex = source.indexOf('var(', searchIndex);
		if (functionIndex === -1) {
			break;
		}

		let depth = 1;
		let commaIndex = -1;
		let cursor = functionIndex + 4;
		while (cursor < source.length && depth > 0) {
			const character = source[cursor];
			if (character === '(') {
				depth += 1;
			} else if (character === ')') {
				depth -= 1;
			} else if (character === ',' && depth === 1 && commaIndex === -1) {
				commaIndex = cursor;
			}

			cursor += 1;
		}

		const firstArgument = source.slice(
			functionIndex + 4,
			commaIndex === -1 ? cursor - 1 : commaIndex
		);
		const variableMatch = firstArgument.match(/^\s*(--musify-[\w-]+)/);
		if (variableMatch) {
			references.push({
				name: variableMatch[1],
				index: functionIndex,
				hasFallback: commaIndex !== -1
			});
		}

		searchIndex = functionIndex + 4;
	}

	return references;
}

function lineNumberAt(source, index) {
	return source.slice(0, index).split('\n').length;
}

function collectImportSpecifiers(source) {
	const specifiers = [];
	const patterns = [
		/\b(?:import|export)\s+(?:[^'";]*?\s+from\s*)?['"]([^'"]+)['"]/g,
		/\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g
	];

	for (const pattern of patterns) {
		let match;
		while ((match = pattern.exec(source))) {
			specifiers.push({ specifier: match[1], index: match.index });
		}
	}

	return specifiers;
}

const files = (
	await Promise.all(sourceRoots.map((root) => listFiles(path.join(repositoryRoot, root))))
).flat();
const fileContents = await Promise.all(
	files.map(async (filePath) => ({
		filePath,
		source: await readFile(filePath, 'utf8')
	}))
);
const errors = [];
const definitions = new Set();

for (const { filePath, source } of fileContents) {
	if (!styleExtensions.has(path.extname(filePath))) {
		continue;
	}

	const activeSource = stripComments(source);
	for (const styleSource of collectStyleSources(filePath, source)) {
		const activeStyle = stripComments(styleSource.source);
		for (const name of collectCustomPropertyDefinitions(activeStyle).keys()) {
			definitions.add(name);
		}
	}

	for (const match of activeSource.matchAll(/\bstyle:(--musify-[\w-]+)/g)) {
		definitions.add(match[1]);
	}
}

for (const { filePath, source } of fileContents) {
	const relativePath = path.relative(repositoryRoot, filePath).replaceAll(path.sep, '/');
	const uncommentedSource = stripComments(source);

	for (const { specifier, index } of collectImportSpecifiers(uncommentedSource)) {
		if (specifier.startsWith('#lib/music/')) {
			errors.push(relativePath + ':' + lineNumberAt(source, index) + ': stale #lib/music/ import');
		}

		if (relativePath.startsWith('Src/lib/components/') && specifier.startsWith('#lib/server/')) {
			errors.push(
				relativePath +
					':' +
					lineNumberAt(source, index) +
					': component imports server-only module ' +
					JSON.stringify(specifier)
			);
		}
	}

	if (styleExtensions.has(path.extname(filePath))) {
		for (const styleSource of collectStyleSources(filePath, source)) {
			const activeSource = stripComments(styleSource.source);
			for (const reference of collectVariableReferences(activeSource)) {
				if (
					!reference.hasFallback &&
					!definitions.has(reference.name) &&
					!isKnownOptionalForwardedHook(relativePath, styleSource, reference.name)
				) {
					errors.push(
						relativePath +
							':' +
							lineNumberAt(source, styleSource.offset + reference.index) +
							': undefined ' +
							reference.name +
							' reference has no fallback'
					);
				}
			}
		}
	}
}

if (errors.length > 0) {
	console.error('Style contract checks found issues:');
	for (const error of errors) {
		console.error('  ' + error);
	}

	process.exitCode = 1;
} else {
	console.log('Style contract checks passed.');
}
