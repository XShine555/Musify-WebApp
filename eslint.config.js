// Generated from Standards. Edit it there.

import stylistic from '@stylistic/eslint-plugin';
import svelte from 'eslint-plugin-svelte';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

// Files covered by tsconfig.json get type-aware rules. Tests and tool configs sit outside it, so
// they are parsed without type information and only receive the rules that do not need it.
const TYPED_FILES = ['src/**/*.ts', 'src/**/*.svelte', 'src/**/*.svelte.ts'];
const UNTYPED_TS_FILES = ['**/*.ts'];
const SCRIPT_FILES = ['**/*.js', '**/*.mjs', '**/*.cjs'];

// Every rule starts as a warning while the existing code is measured. Raise them to
// "error" in Standards once a repository is clean.
function downgradeToWarning(ruleEntry) {
	if (Array.isArray(ruleEntry)) {
		const [severity, ...options] = ruleEntry;

		return [downgradeToWarning(severity), ...options];
	}

	if (ruleEntry === 'error' || ruleEntry === 2) {
		return 'warn';
	}

	return ruleEntry;
}

const svelteRecommended = svelte.configs['flat/recommended'].map((config) => {
	if (!config.rules) {
		return config;
	}

	const rules = Object.fromEntries(
		Object.entries(config.rules).map(([name, entry]) => [name, downgradeToWarning(entry)])
	);

	return { ...config, rules };
});

export default defineConfig(
	globalIgnores([
		'.svelte-kit/',
		'.tools/',
		'.figwright/',
		'build/',
		'node_modules/',
		'static/',
		'Static/',
		'src/lib/api/schema.d.ts',
		'src/lib/api/playback-schema.d.ts'
	]),

	tseslint.configs.base,
	...svelteRecommended,

	{
		files: TYPED_FILES,
		languageOptions: {
			parserOptions: {
				projectService: true,
				tsconfigRootDir: import.meta.dirname,
				extraFileExtensions: ['.svelte']
			}
		}
	},

	{
		files: ['**/*.svelte', '**/*.svelte.ts', '**/*.svelte.js'],
		languageOptions: {
			parserOptions: {
				parser: tseslint.parser
			}
		}
	},

	{
		files: [...UNTYPED_TS_FILES, ...TYPED_FILES, ...SCRIPT_FILES],
		plugins: {
			'@stylistic': stylistic
		},
		rules: {
			eqeqeq: ['warn', 'always'],
			curly: ['warn', 'all'],
			'@stylistic/max-statements-per-line': ['warn', { max: 1 }],
			'@stylistic/padding-line-between-statements': [
				'warn',
				{ blankLine: 'always', prev: 'block-like', next: '*' },
				{ blankLine: 'always', prev: '*', next: 'return' }
			]
		}
	},

	{
		files: TYPED_FILES,
		rules: {
			'@typescript-eslint/no-floating-promises': 'warn',
			'@typescript-eslint/no-misused-promises': 'warn',
			'@typescript-eslint/no-explicit-any': 'warn',
			'@typescript-eslint/no-non-null-assertion': 'warn',
			'@typescript-eslint/consistent-type-imports': 'warn',
			'@typescript-eslint/switch-exhaustiveness-check': 'warn'
		}
	},

	{
		files: UNTYPED_TS_FILES,
		ignores: TYPED_FILES,
		rules: {
			'@typescript-eslint/no-explicit-any': 'warn',
			'@typescript-eslint/no-non-null-assertion': 'warn',
			'@typescript-eslint/consistent-type-imports': 'warn'
		}
	},

	{
		files: SCRIPT_FILES,
		extends: [tseslint.configs.disableTypeChecked]
	}
);
