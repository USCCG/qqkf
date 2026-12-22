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

	await page.getByRole('link', { name: 'Logbook' }).click();
	await expect(page.getByRole('listitem')).toContainText('LHR → HND');
	await page.getByRole('link', { name: 'Stats' }).click();
	await expect(page.getByRole('row', { name: /United Kingdom/ })).toBeVisible();
});

test('edits and deletes a flight', async ({ page }) => {
	await page.goto('/add');
	await page.getByLabel('Date').fill('2026-03-01');
	await page.getByLabel('From').fill('LHR');
	await page.getByLabel('To').fill('HND');
	await page.getByRole('button', { name: 'Save' }).click();
	await page.getByRole('link', { name: 'Logbook' }).click();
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

// Edited by LLM, model GPT-6
test('exports encrypted JSON that can be restored elsewhere', async ({ page, browser }) => {
	await page.goto('/add');
	await page.getByLabel('Date').fill('2026-03-01');
	await page.getByLabel('From').fill('LHR');
	await page.getByLabel('To').fill('HND');
	await page.getByRole('button', { name: 'Save' }).click();
	await expect(page.getByRole('status')).toHaveText('Flight saved.');
	await page.getByRole('link', { name: 'Settings' }).click();
	await page.getByLabel('Passphrase').fill('correct horse');
	const download = page.waitForEvent('download');
	await page.getByRole('button', { name: 'Export encrypted JSON' }).click();
	const file = await (await download).path();

	// A new context has its own, empty database.
	const other = await (await browser.newContext()).newPage();
	await other.goto('/settings');
	await other.getByLabel('Restore from JSON').setInputFiles(file);
	await expect(other.getByRole('status').first()).toContainText('wrong passphrase');
	await other.getByLabel('Passphrase').fill('correct horse');
	await other.getByLabel('Restore from JSON').setInputFiles(file);
	await expect(other.getByRole('status')).toHaveText('Records updated: 1');
	await other.getByRole('link', { name: 'Logbook' }).click();
	await expect(other.getByRole('listitem').filter({ hasText: 'LHR → HND' })).toBeVisible();
});

test('keeps network settings', async ({ page }) => {
	await page.goto('/settings');
	await page.getByLabel('Nostr relays').fill('wss://relay.example');
	await page.getByRole('button', { name: 'Save' }).click();
	await page.reload();
	await expect(page.getByLabel('Nostr relays')).toHaveValue('wss://relay.example');
});

test('fills in the recommended relays', async ({ page }) => {
	await page.goto('/settings');
	await page.getByRole('button', { name: 'Use these relays' }).click();
	await page.getByRole('button', { name: 'Save' }).click();
	await page.reload();
	await expect(page.getByLabel('Nostr relays')).toHaveValue(/wss:\/\/nos\.lol\n/);
});
