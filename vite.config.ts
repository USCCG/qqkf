import { paraglideVitePlugin } from '@inlang/paraglide-js';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

/** Sub-path the app is served from, e.g. "/quanqiukefei" on GitHub project pages. */
function basePath(): '' | `/${string}` {
	const value = process.env['BASE_PATH'] ?? '';
	return value.startsWith('/') && value !== '/' ? (value as `/${string}`) : '';
}

export default defineConfig({
	plugins: [
		// Keep these options in step with the `i18n` script in package.json.
		paraglideVitePlugin({
			project: './project.inlang',
			outdir: './src/lib/paraglide',
			strategy: ['preferredLanguage', 'baseLocale']
		}),
		sveltekit({
			compilerOptions: {
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			// Static files only. 404.html lets hosts serve deep links to the client router.
			adapter: adapter({ fallback: '404.html' }),
			paths: { base: basePath() }
		})
	]
});
