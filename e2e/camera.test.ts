import { expect, test } from '@playwright/test';

// Chromium's synthetic camera: this checks the camera lifecycle, not decoding.
test.use({
	permissions: ['camera'],
	launchOptions: { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] }
});

test('opens and closes the camera', async ({ page }) => {
	await page.goto('/add');
	await page.getByRole('button', { name: 'Scan with the camera' }).click();
	await expect(page.getByLabel('Camera view')).toBeVisible();
	await expect(page.getByLabel('Camera view')).toHaveJSProperty('paused', false);

	await page.getByRole('button', { name: 'Stop camera' }).click();
	await expect(page.getByLabel('Camera view')).toBeHidden();
});
