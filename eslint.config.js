import stylistic from '@stylistic/eslint-plugin';
import svelte from 'eslint-plugin-svelte';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

// Files covered by tsconfig.json get type-aware rules. Tests and tool configs sit outside it, so
// they are parsed without type information and only receive the rules that do not need it.
const TYPED_FILES = ['src/**/*.ts', 'src/**/*.svelte', 'src/**/*.svelte.ts'];
const UNTYPED_TS_FILES = ['**/*.ts'];
const SCRIPT_FILES = ['**/*.js', '**/*.mjs', '**/*.cjs'];

// Abstract no-op overrides keep their parameters, so `_`-prefixed arguments are allowed. Destructuring that drops fields through a rest sibling is allowed too.
const UNUSED_VARS_RULE = ['error', { argsIgnorePattern: '^_', ignoreRestSiblings: true }];

// Every enabled rule is an error, including those that the recommended configs report as warnings.
function raiseToError(ruleEntry) {
	if (Array.isArray(ruleEntry)) {
		const [severity, ...options] = ruleEntry;

		return [raiseToError(severity), ...options];
	}

	if (ruleEntry === 'warn' || ruleEntry === 1) {
		return 'error';
	}

	return ruleEntry;
}

const svelteRecommended = svelte.configs['flat/recommended'].map((config) => {
	if (!config.rules) {
		return config;
	}

	const rules = Object.fromEntries(
		Object.entries(config.rules).map(([name, entry]) => [name, raiseToError(entry)])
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
			eqeqeq: ['error', 'always'],
			curly: ['error', 'all'],
			'@stylistic/max-statements-per-line': ['error', { max: 1 }],
			'@stylistic/padding-line-between-statements': [
				'error',
				{ blankLine: 'always', prev: 'block-like', next: '*' },
				{ blankLine: 'always', prev: '*', next: 'return' }
			]
		}
	},

	{
		files: TYPED_FILES,
		rules: {
			'@typescript-eslint/no-floating-promises': 'error',
			'@typescript-eslint/no-misused-promises': 'error',
			'@typescript-eslint/no-explicit-any': 'error',
			'@typescript-eslint/no-non-null-assertion': 'error',
			'@typescript-eslint/consistent-type-imports': 'error',
			'@typescript-eslint/switch-exhaustiveness-check': 'error',
			'@typescript-eslint/no-unused-vars': UNUSED_VARS_RULE
		}
	},

	{
		files: UNTYPED_TS_FILES,
		ignores: TYPED_FILES,
		rules: {
			'@typescript-eslint/no-explicit-any': 'error',
			'@typescript-eslint/no-non-null-assertion': 'error',
			'@typescript-eslint/consistent-type-imports': 'error',
			'@typescript-eslint/no-unused-vars': UNUSED_VARS_RULE
		}
	},

	{
		// The rule cannot tell reactive state from a local Set, URL or URLSearchParams, and its
		// reactive replacements only add overhead there. Reactive collections use $state.
		files: ['**/*.svelte', '**/*.svelte.ts', '**/*.svelte.js'],
		rules: {
			'svelte/prefer-svelte-reactivity': 'off'
		}
	},

	{
		files: SCRIPT_FILES,
		extends: [tseslint.configs.disableTypeChecked]
	}
);
