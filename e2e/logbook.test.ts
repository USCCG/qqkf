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

test('edits and deletes a flight', async ({ page }) => {
	await page.goto('/add');
	await page.getByLabel('Date').fill('2026-03-01');
	await page.getByLabel('From').fill('LHR');
	await page.getByLabel('To').fill('HND');
	await page.getByRole('button', { name: 'Save' }).click();
	await page.getByRole('link', { name: 'Home' }).click();
	await page.getByRole('link', { name: /LHR/ }).click();

	await page.getByRole('button', { name: 'Edit' }).click();
	await page.getByLabel('Seat').fill('12a');
	await page.getByLabel('Departure time').fill('09:00');
	await page.getByLabel('Arrival time').fill('06:00');
	await page.getByRole('button', { name: 'Save' }).click();
	// The details come back only once the change is stored.
	await expect(page.getByRole('definition').filter({ hasText: '12A' })).toBeVisible();
	// A reload also checks that the deep link and the database both work.
	await page.reload();
	await expect(page.getByRole('definition').filter({ hasText: '12A' })).toBeVisible();

	await expect(page.getByRole('definition').filter({ hasText: '12 h 0 min' })).toBeVisible();

	page.on('dialog', (dialog) => void dialog.accept());
	await page.getByRole('button', { name: 'Delete' }).click();
	await expect(page.getByText('A flight logbook')).toBeVisible();
});
