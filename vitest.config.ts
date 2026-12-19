import { defineConfig } from 'vitest/config';

// Unit tests cover plain TypeScript modules; the UI is covered end to end by Playwright.
export default defineConfig({
	test: { include: ['src/**/*.test.ts'] }
});
