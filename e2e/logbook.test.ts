import { expect, test } from '@playwright/test';

test('adds a flight by searching for airports', async ({ page }) => {
	await page.goto('/add');
	await page.getByLabel('From').fill('heathrow');
	await page.getByRole('option', { name: /London Heathrow/ }).click();
	await page.getByLabel('To').fill('HND');
	await page.getByRole('button', { name: 'Save' }).click();
	await expect(page.getByRole('alert')).toContainText('Check the highlighted fields');

	await page.getByLabel('Date').fill('2026-03-01');
	await page.getByRole('button', { name: 'Save' }).click();
	await expect(page.getByRole('status')).toHaveText('Flight saved.');

	await page.getByRole('link', { name: 'Home' }).click();
	await expect(page.getByRole('listitem')).toContainText('LHR → HND');
});
