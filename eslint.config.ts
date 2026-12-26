import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import svelte from 'eslint-plugin-svelte';
import { defineConfig } from 'eslint/config';
import globals from 'globals';
import { fileURLToPath } from 'node:url';
import ts from 'typescript-eslint';

export default defineConfig(
	{ ignores: ['build/', '.svelte-kit/', 'test-results/', 'src/lib/paraglide/'] },
	js.configs.recommended,
	ts.configs.strictTypeChecked,
	ts.configs.stylisticTypeChecked,
	svelte.configs.recommended,
	prettier,
	svelte.configs.prettier,
	{
		languageOptions: {
			globals: { ...globals.browser, ...globals.node },
			parserOptions: {
				projectService: true,
				extraFileExtensions: ['.svelte'],
				tsconfigRootDir: fileURLToPath(new URL('.', import.meta.url))
			}
		},
		rules: {
			// Allows `const { omitted, ...rest } = object`.
			'@typescript-eslint/no-unused-vars': ['error', { ignoreRestSiblings: true }],
			// TypeScript already reports undefined names, and more accurately.
			'no-undef': 'off',
			'@typescript-eslint/no-explicit-any': 'error',
			'@typescript-eslint/explicit-function-return-type': ['error', { allowExpressions: true }],
			'@typescript-eslint/explicit-module-boundary-types': 'error',
			'@typescript-eslint/consistent-type-imports': 'error',
			'@typescript-eslint/switch-exhaustiveness-check': 'error',
			// Heavy code must stay out of the initial bundle. Import it from a `*.lazy.*`
			// module, and load that module with `await import()`.
			'@typescript-eslint/no-restricted-imports': [
				'error',
				{
					patterns: [
						{
							regex:
								'^(maplibre-gl|svelte-maplibre-gl|zxing-wasm|trystero|aws4fetch)(/|$)|\\.lazy(\\.|$)',
							allowTypeImports: true,
							message: 'Load heavy code with a dynamic import().'
						}
					]
				}
			]
		}
	},
	{
		// Tampermonkey installs the plain JavaScript file directly.
		files: ['static/qqkf.user.js'],
		extends: [ts.configs.disableTypeChecked],
		rules: { 'no-undef': 'error', '@typescript-eslint/explicit-function-return-type': 'off' }
	},
	{
		files: ['**/*.lazy.ts', '**/*.lazy.svelte'],
		rules: { '@typescript-eslint/no-restricted-imports': 'off' }
	},
	{
		files: ['**/*.svelte', '**/*.svelte.ts'],
		languageOptions: { parserOptions: { parser: ts.parser } }
	},
	{
		// User-visible text must come from messages/, never from markup.
		files: ['**/*.svelte'],
		rules: {
			'no-restricted-syntax': [
				'error',
				{
					selector: ':not(SvelteStyleElement) > SvelteText[value=/\\p{L}/u]',
					message: 'Use a message from #lib/paraglide/messages.js instead of literal text.'
				},
				{
					selector:
						'SvelteAttribute[key.name=/^(alt|aria-label|placeholder|title)$/] > SvelteLiteral[value=/\\p{L}/u]',
					message: 'Use a message for this attribute.'
				}
			]
		}
	}
);
