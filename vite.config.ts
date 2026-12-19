import { paraglideVitePlugin } from '@inlang/paraglide-js';
import adapter from '@sveltejs/adapter-static';
import { withPwa } from '@vite-pwa/sveltekit';
import { defineConfig } from 'vite';

/** Sub-path the app is served from, e.g. "/quanqiukefei" on GitHub project pages. */
function basePath(): '' | `/${string}` {
	const value = process.env['BASE_PATH'] ?? '';
	return value.startsWith('/') && value !== '/' ? (value as `/${string}`) : '';
}

export default defineConfig({
	build: {
		// BeerCSS points at dozens of shapes and icon fonts that the app does not use. Inlined
		// they would double the stylesheet; as files they are never fetched.
		assetsInlineLimit: (file) => (file.includes('beercss') ? false : undefined)
	},
	plugins: [
		// Keep these options in step with the `i18n` script in package.json.
		paraglideVitePlugin({
			project: './project.inlang',
			outdir: './src/lib/paraglide',
			strategy: ['preferredLanguage', 'baseLocale']
		}),
		// Wraps the sveltekit() plugin so that a service worker is generated for offline use.
		withPwa(
			{
				compilerOptions: {
					runes: ({ filename }) =>
						filename.split(/[/\\]/).includes('node_modules') ? undefined : true
				},
				// Static files only. 404.html lets hosts serve deep links to the client router.
				adapter: adapter({ fallback: '404.html' }),
				paths: { base: basePath() }
			},
			{
				// The user chooses when to reload, so an update never interrupts data entry.
				registerType: 'prompt',
				base: `${basePath()}/`,
				scope: `${basePath()}/`,
				// Includes the bundled datasets, so airport search works offline.
				generateSW: {
					globPatterns: ['client/**/*.{js,css,ico,png,svg,webmanifest,wasm}', 'client/data/*.json'],
					globIgnores: ['client/_app/immutable/assets/*.svg']
				},
				kit: { adapterFallback: '404.html', spa: true },
				manifest: {
					name: 'Quanqiukefei',
					short_name: 'Quanqiukefei',
					description: 'A flight logbook that stays on your device.',
					start_url: './',
					scope: './',
					display: 'standalone',
					theme_color: '#2563eb',
					background_color: '#ffffff',
					icons: [
						{ src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
						{ src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
						{ src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
						{
							src: 'maskable-icon-512x512.png',
							sizes: '512x512',
							type: 'image/png',
							purpose: 'maskable'
						}
					]
				}
			}
		)
	]
});
