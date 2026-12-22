import { expect, test } from '@playwright/test';

// The tile host is stubbed with an empty style, so the test needs no network.
test.use({ serviceWorkers: 'block' });

// Edited by LLM, model GPT-6
test('draws routes even when the tile host is unavailable', async ({ page }) => {
	await page.route('https://tiles.openfreemap.org/**', (route) =>
		route.fulfill({
			json: { version: 8, sources: {}, layers: [] },
			headers: { 'access-control-allow-origin': '*' }
		})
	);
	const errors: string[] = [];
	page.on('pageerror', (error) => errors.push(error.message));
	page.on('console', (message) => {
		if (message.type() === 'error') errors.push(message.text());
	});

	await page.goto('/add');
	await page.getByLabel('Date').fill('2026-03-01');
	await page.getByLabel('From').fill('LHR');
	await page.getByLabel('To').fill('HND');
	await page.getByRole('button', { name: 'Save' }).click();
	await expect(page.getByRole('status')).toHaveText('Flight saved.');
	await page.getByRole('link', { name: 'Map' }).click();

	await expect(page.locator('canvas')).toBeVisible();
	// Give the worker time to load and draw before looking for errors.
	await page.waitForTimeout(1000);
	expect(errors).toEqual([]);

	// Authored by LLM, model GPT-6
	await page.route('https://tiles.openfreemap.org/**', (route) => route.abort());
	await page.reload();
	const flat = page.getByRole('img', { name: 'Route map' });
	await expect(flat).toBeVisible();
	await expect(flat.locator('circle')).toHaveCount(2);
});
