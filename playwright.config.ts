import { defineConfig, devices } from '@playwright/test';

const port = 4173;

export default defineConfig({
	testDir: 'e2e',
	forbidOnly: !!process.env['CI'],
	use: { baseURL: `http://localhost:${String(port)}` },
	projects: [{ name: 'chromium', use: devices['Desktop Chrome'] }],
	// Serve the real static output, the way a static host would.
	webServer: {
		command: `pnpm exec sirv build --single 404.html --port ${String(port)}`,
		port,
		reuseExistingServer: false
	}
});
