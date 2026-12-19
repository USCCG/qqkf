import { expect, test } from '@playwright/test';

test('starts, and starts again offline', async ({ page, context }) => {
	await page.goto('/');
	await expect(page.getByRole('heading', { name: 'Quanqiukefei' })).toBeVisible();

	await page.evaluate(() => navigator.serviceWorker.ready);
	await page.reload();
	await context.setOffline(true);
	await page.reload();

	await expect(page.getByRole('heading', { name: 'Quanqiukefei' })).toBeVisible();
});
