/// <reference types="vite-plugin-pwa/svelte" />
// See https://svelte.dev/docs/kit/types#app.d.ts
declare global {
	interface ImportMetaEnv {
		/** OAuth client ID for Google Drive backup. Not a secret. */
		readonly VITE_GOOGLE_CLIENT_ID?: string;
	}

	namespace App {}
}

export {};
